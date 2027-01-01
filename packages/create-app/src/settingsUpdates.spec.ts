import { Effect } from "effect";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { packageJson, pieces, pins } from "#test/settingEdits.ts";
import { updates } from "#test/updates.ts";
import {
	appCommits,
	createdWith010,
	installedChangelog,
	installedSource,
	lockfileHoldsYoung,
	published010,
	starterAt010,
	starterAt020,
	starterPins,
} from "#test/updateTraits.ts";

function disk(name: string) {
	return (project: string) => project.replace(/volume\("[^"]+"/u, `volume("${name}"`);
}

updates.it(
	"an update joins the settings that my-app and the starter changed side by side, says which of my-app's own it kept, keeps the name of the database's disk, and keeps a dropped starter file that my-app's screen imports",
	[
		starterAt010("ships a switch that nothing uses and a slider that only its own page uses", {
			".railway/project.ts": disk("postgres-data"),
			"pnpm-workspace.copy.yaml": pins({ "railway": "3.0.0" }),
			"src/client/ui/slider.tsx": "export const Slider = 1;\n",
			"src/client/ui/switch.tsx": "export const Switch = 1;\n",
			"src/client/Volume.ts": 'import { Slider } from "#client/ui/slider.tsx";\nexport const volume = Slider;\n',
		}),
		createdWith010("--minimal"),
		published010,
		appCommits("adds a font, a script and a screen with the switch, and has its own start script", {
			"package.json": packageJson({
				dependencies: { "fontsource-inter": "catalog:" },
				scripts: { ship: "node ship.ts", start: "node my-start.ts" },
			}),
			"pnpm-workspace.yaml": pins({ "fontsource-inter": "5.0.0" }),
			"src/client/Lamp.ts": 'import { Switch } from "#client/ui/switch.tsx";\nexport const lamp = Switch;\n',
		}),
		starterAt020("raises a pin beside the font, adds a script beside my-app's, changes start, names the disk differently and drops both components", {
			".railway/project.ts": disk("postgres-disk"),
			"package.json": packageJson({ scripts: { "ship:check": "node check.ts", start: "node starter-start.ts" } }),
			"pnpm-workspace.copy.yaml": pins({ "railway": "9.5.0" }),
			"src/client/ui/slider.tsx": null,
			"src/client/ui/switch.tsx": null,
			"src/client/Volume.ts": "export const volume = 1;\n",
		}),
	],
	function* ({ answer, exists, file, update }) {
		yield* update();

		yield* outcomes([
			["kept setting", () => answer(), expect.stringContaining('The starter now has:\nscripts.start: "node starter-start.ts"\n')],
			["answer", () => answer(), expect.stringContaining("Applied create-app 0.2.0.")],
			["my-app's start", () => file("package.json"), expect.stringContaining('"start": "node my-start.ts"')],
			["my-app's script", () => file("package.json"), expect.stringContaining('"ship": "node ship.ts"')],
			["the starter's new script", () => file("package.json"), expect.stringContaining('"ship:check": "node check.ts"')],
			["both pins", () => file("pnpm-workspace.yaml"), expect.stringMatching(/ {2}"?fontsource-inter"?: 5\.0\.0\n {2}"?railway"?: 9\.5\.0\n/u)],
			["the disk's name", () => answer(), expect.stringContaining("Kept the name postgres-data of the database's disk")],
			["the database's disk", () => file(".railway/project.ts"), expect.stringContaining('volume("postgres-data")')],
			["the switch in use", () => exists("src/client/ui/switch.tsx"), true],
			["the slider only the starter used", () => exists("src/client/ui/slider.tsx"), false],
		]);
	},
);

const SHARED_WORKFLOW = "ShivaeDev/platform/.github/workflows/app-ci.yml";

const CHANGELOG = `# Changelog

## 1.9.0 - 2026-12-25

### Changed

- \`@shivaedev/http\`: \`makeApiClient\` is faster.

### Breaking

- \`@shivaedev/http\`: \`makeApiClient\` takes no \`schema\`.
- \`@shivaedev/github\`: \`makeApiClient\` is gone.
- \`@shivaedev/http\`: \`makeApiClient\` takes no \`retries\`.
- \`@shivaedev/server\`: A list takes the place of \`apiWarnings\`.
- \`@shivaedev/http\`: The owner moves the key into a file.

## 1.1.0 - 2026-12-24

### Breaking

- \`@shivaedev/errors\`: \`taxonomy.ts\` is now \`failures.ts\`.

## 1.0.0 - 2026-12-23

### Breaking

- \`@shivaedev/http\`: \`makeApiClient\` is new.
`;

updates.it(
	"an update shows the breaking changes since my-app's version that my-app has to change or read, with the files, and leaves out one that takes away a name my-app never used",
	[
		starterPins("previous", "1.0.0"),
		createdWith010("--minimal"),
		published010,
		appCommits("calls an outside API", {
			"src/server/weather.ts": `import {
	apiWarnings,
	makeApiClient,
} from "@shivaedev/http/apiClient.ts";
import type { NotFound } from "@shivaedev/errors/taxonomy.ts";
export const weather = makeApiClient({ schema: Forecast });
`,
		}),
		starterPins("current", "1.9.0"),
		starterAt020("is unchanged", {}),
		installedChangelog("@shivaedev/platform", CHANGELOG),
		installedSource("@shivaedev/http", "index.ts", {
			after: "makeApiClient()",
			before: "export const apiWarnings = makeApiClient({ retries, schema })",
		}),
	],
	function* ({ answer, update }) {
		yield* update();

		yield* outcomes([
			[
				"answer",
				() => answer(),
				expect.stringContaining(`2 of 6 breaking changes took away a name that this app still has. Start with these:
- \`@shivaedev/http\`: \`makeApiClient\` takes no \`schema\`.
  Used in src/server/weather.ts
- \`@shivaedev/server\`: A list takes the place of \`apiWarnings\`.
  Used in src/server/weather.ts

1 of 6 breaking changes name nothing that can be looked up in this app, such as a step for its owner. Read them:
- \`@shivaedev/http\`: The owner moves the key into a file.

1 of 6 breaking changes are about something this app imports. Read them, because a typecheck does not find all:
- \`@shivaedev/errors\`: \`taxonomy.ts\` is now \`failures.ts\`.
  Imported in src/server/weather.ts
`),
			],
		]);
	},
);

updates.it(
	"an update rewrites my-app's imports of what a release moved to another module, and names an import that is gone without a word in the changelogs",
	[
		starterPins("previous", "1.0.0"),
		createdWith010("--minimal"),
		published010,
		appCommits("calls an outside API", {
			"src/server/weather.ts":
				'import { type ApiClient, makeApiClient } from "@shivaedev/http/apiClient.ts";\nimport { retried, retryAfter } from "@shivaedev/http/retries.ts";\n',
		}),
		starterPins("current", "1.9.0"),
		starterAt020("is unchanged", {}),
		installedSource("@shivaedev/http", "apiClient.ts", {
			after: "export const makeApiClient = 2;\n",
			before: "export interface ApiClient {}\nexport const makeApiClient = 1;\n",
		}),
		installedSource("@shivaedev/http", "ApiClient.ts", { after: "export interface ApiClient {}\n", before: "" }),
		installedSource("@shivaedev/http", "retries.ts", {
			after: "export const retryAfter = 2;\n",
			before: "export const retried = 1;\nexport const retryAfter = 1;\n",
		}),
	],
	function* ({ answer, file, update }) {
		yield* update();

		yield* outcomes([
			[
				"imports",
				() => file("src/server/weather.ts"),
				`import { type ApiClient } from "@shivaedev/http/ApiClient.ts";
import { makeApiClient } from "@shivaedev/http/apiClient.ts";
import { retried, retryAfter } from "@shivaedev/http/retries.ts";
`,
			],
			["moved", () => answer(), expect.stringContaining("ApiClient from @shivaedev/http/apiClient.ts is in @shivaedev/http/ApiClient.ts now\n")],
			["gone", () => answer(), expect.stringContaining("retried from @shivaedev/http/retries.ts\n  Imported in src/server/weather.ts\n")],
		]);
	},
);

updates.it(
	"an app that create-app did not make gets the release's packages, its CI workflow and the breaking changes, and nothing of the starter",
	[
		starterPins("previous", "1.0.0"),
		createdWith010("--minimal"),
		appCommits("has no record of create-app, its own runner for an older CI workflow and calls an outside API", {
			".create-app.json": null,
			".github/workflows/ci.yml": `jobs:\n  check:\n    uses: ${SHARED_WORKFLOW}@8981a3c\n    with:\n      runner: my-runner\n`,
			"src/server/weather.ts": 'import { makeApiClient } from "@shivaedev/http/apiClient.ts";\n',
		}),
		starterPins("current", "1.9.0"),
		starterAt020("brings a new file", { "added.txt": "starter file\n" }),
		installedChangelog("@shivaedev/platform", CHANGELOG),
	],
	function* ({ answer, exists, file, frameworkPins, update }) {
		yield* update();

		yield* outcomes([
			["platform's pin", () => Effect.map(frameworkPins(), (pinned) => pinned["@shivaedev/platform"]), "1.9.0"],
			["breaking changes", () => answer(), expect.stringContaining("2 of 6 breaking changes are about something this app imports.")],
			["answer", () => answer(), expect.stringContaining("Applied create-app 0.2.0.")],
			[
				"CI",
				() => file(".github/workflows/ci.yml"),
				expect.stringMatching(/^jobs:\n {2}check:\n {4}uses: \S+app-ci\.yml@[\da-f]{40}\n {4}with:\n {6}runner: my-runner\n$/u),
			],
			["the starter's new file", () => exists("added.txt"), false],
			["the record", () => exists(".create-app.json"), false],
		]);
	},
);

updates.it(
	"an app that took every new version of a package waits 7 days after its next update, and older versions replace those in its lockfile that are younger",
	[
		starterPins("previous", "1.0.0"),
		createdWith010("--minimal"),
		appCommits("has no record of create-app and no wait for new versions", {
			".create-app.json": null,
			"pnpm-workspace.yaml": (source) => source.replace(/^minimumReleaseAge:.*\n/mu, ""),
		}),
		starterPins("current", "1.9.0"),
		starterAt020("is unchanged", {}),
		lockfileHoldsYoung("seroval", "@acme/dates"),
	],
	function* ({ answer, file, update }) {
		yield* update();

		yield* outcomes([
			["setting", () => file("pnpm-workspace.yaml"), expect.stringMatching(/^minimumReleaseAge: 10080\n/u)],
			["what is new", () => answer(), expect.stringContaining("pnpm now takes no version of a package before it is 7 days old")],
			["replaced versions", () => answer(), expect.stringContaining("older versions took their place:\nseroval@1.9.12\n@acme/dates@1.9.12\n")],
			["answer", () => answer(), expect.stringContaining("Applied create-app 0.2.0.")],
		]);
	},
);

const PIECES = {
	"@shivaedev/deploy": "1.0.0",
	"@shivaedev/github": "1.0.0",
	"@shivaedev/platform": "1.0.0",
	"@shivaedev/webhooks": "1.0.0",
};

updates.it(
	"an update gives every framework piece my-app refers to the release's version, also one the starter starts to use, keeps a newer one, keeps the pieces my-app added itself, removes the pins nothing refers to and leaves no conflict beside a pin of an old release",
	[
		starterPins("previous", "1.0.0"),
		starterAt010("does not use heavy-lock yet and pins react-table at 9.0.0", {
			"package.json": packageJson({ devDependencies: { "@shivaedev/heavy-lock": null } }),
			"pnpm-workspace.copy.yaml": pins({ "@tanstack/react-table": "9.0.0" }),
		}),
		createdWith010("--minimal"),
		published010,
		appCommits(
			"adds the github piece and one of its own, raises deploy past the next release and still pins react-table and webhooks, which nothing uses",
			{
				"package.json": packageJson({ dependencies: { "@acme/own": "catalog:framework", "@shivaedev/github": "catalog:framework" } }),
				"pnpm-workspace.yaml": (source) =>
					pieces({ "@shivaedev/deploy": "1.10.0" })(pins({ "@tanstack/react-table": "9.0.0" })(source)).concat(
						'    # Issues live on GitHub.\n    "@shivaedev/github": 1.0.0\n    "@acme/own": 3.0.0\n    "@shivaedev/webhooks": 1.0.0\n',
					),
			},
		),
		starterPins("current", "1.9.0"),
		starterAt020("uses heavy-lock and has a newer railway", {
			"package.json": packageJson({ devDependencies: { "@shivaedev/heavy-lock": "workspace:*" } }),
			"pnpm-workspace.copy.yaml": pins({ "railway": "9.9.9" }),
		}),
	],
	function* ({ answer, file, frameworkPins, unusedPins, update }) {
		const before = yield* frameworkPins();
		expect(before).toMatchObject({ ...PIECES, "@acme/own": "3.0.0", "@shivaedev/deploy": "1.10.0" });
		expect(before).not.toHaveProperty(["@shivaedev/heavy-lock"]);

		yield* update();

		const { "@shivaedev/webhooks": _unused, ...used } = before;
		yield* outcomes([
			["answer", () => answer(), expect.stringContaining("Applied create-app 0.2.0.")],
			[
				"framework pins",
				() => frameworkPins(),
				{
					...Object.fromEntries(Object.keys(used).map((name) => [name, "1.9.0"])),
					"@acme/own": "3.0.0",
					"@shivaedev/deploy": "1.10.0",
					"@shivaedev/heavy-lock": "1.9.0",
				},
			],
			["pins nothing refers to", () => unusedPins(), []],
			["my-app's comment", () => file("pnpm-workspace.yaml"), expect.stringContaining("    # Issues live on GitHub.\n")],
			["the starter's newer pin", () => file("pnpm-workspace.yaml"), expect.stringMatching(/"?railway"?: 9\.9\.9/u)],
		]);
	},
);
