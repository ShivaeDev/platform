import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { biomeStory, presetInstalled, repositoryHas } from "#test/biomeStory.ts";

const CSS = [
	"::picker-icon { color: red; }",
	"::checkmark { color: red; }",
	"div { appearance: base-select; field-sizing: content; width: calc(anchor-size(width) * 2); }",
	"",
].join("\n");

const REFUSED = [1, 2, 3, 3, 3];

const APPS = [
	["chrome", { browserslist: "chrome 140" }, []],
	["desktop", { browserslist: "electron 38.0" }, []],
	["old-chrome", { browserslist: "chrome 100" }, REFUSED],
	["two-browsers", { browserslist: "chrome 140, firefox 130" }, REFUSED],
	["untargeted", {}, [1, 2, 3, 3]],
] as const;

biomeStory.it(
	"CSS is checked against the browsers its own application declares, and against the shared default where it declares none",
	[
		presetInstalled(),
		repositoryHas(
			...APPS.flatMap(([name, target]) => [
				{ content: JSON.stringify({ name, ...target }), path: `apps/${name}/package.json` },
				{ content: CSS, path: `apps/${name}/src/page.css` },
			]),
			{ content: "electron 38.0\n", path: "apps/config-file/.browserslistrc" },
			{ content: CSS, path: "apps/config-file/src/page.css" },
		),
	],
	function* ({ checks, linesOf }) {
		yield* checks();

		yield* outcomes(
			[...APPS, ["config-file", {}, []] as const].map(
				([name, , lines]) => [name, () => linesOf("lint/suspicious/useBaseline", `apps/${name}/src/page.css`), lines] as const,
			),
		);
	},
);
