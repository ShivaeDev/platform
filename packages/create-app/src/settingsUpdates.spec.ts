import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { updates } from "#test/updates.ts";
import { appCommits, createdWith010, installedChangelog, published010, starterAt010, starterAt020, starterPins } from "#test/updateTraits.ts";

updates.it(
	"an update joins the settings that my-app and the starter changed side by side, says which of my-app's own it kept, and keeps a dropped starter file that my-app's screen imports",
	[
		starterAt010("ships a switch that nothing uses and a slider that only its own page uses", {
			"pnpm-workspace.copy.yaml": (source) => source.replace(/lucide-react: .*/u, "lucide-react: 1.0.0"),
			"src/client/ui/slider.tsx": "export const Slider = 1;\n",
			"src/client/ui/switch.tsx": "export const Switch = 1;\n",
			"src/client/Volume.ts": 'import { Slider } from "#client/ui/slider.tsx";\nexport const volume = Slider;\n',
		}),
		createdWith010("--minimal"),
		published010,
		appCommits("adds a font, a script and a screen with the switch, and has its own start script", {
			"package.json": (source) =>
				source
					.replace(/"start": .*/u, '"start": "node my-start.ts",')
					.replace('"typecheck":', '"ship": "node ship.ts",\n"typecheck":')
					.replace('"dependencies": {', '"dependencies": {\n"fontsource-inter": "catalog:",'),
			"pnpm-workspace.yaml": (source) => source.replace("  lucide-react:", "  fontsource-inter: 5.0.0\n  lucide-react:"),
			"src/client/Lamp.ts": 'import { Switch } from "#client/ui/switch.tsx";\nexport const lamp = Switch;\n',
		}),
		starterAt020("raises an icon pin beside the font, adds a script beside my-app's, changes start and drops both components", {
			"package.json": (source) =>
				source.replace(/"start": .*/u, '"start": "node starter-start.ts",').replace('"typecheck":', '"ship:check": "node check.ts",\n"typecheck":'),
			"pnpm-workspace.copy.yaml": (source) => source.replace(/lucide-react: .*/u, "lucide-react: 1.5.0"),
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
			["both pins", () => file("pnpm-workspace.yaml"), expect.stringContaining("  fontsource-inter: 5.0.0\n  lucide-react: 1.5.0\n")],
			["the switch in use", () => exists("src/client/ui/switch.tsx"), true],
			["the slider only the starter used", () => exists("src/client/ui/slider.tsx"), false],
		]);
	},
);

const CHANGELOG = `# Changelog

## 1.9.0 - 2026-12-25

### Changed

- \`@shivaedev/http\`: \`makeApiClient\` is faster.

### Breaking

- \`@shivaedev/http\`: \`makeApiClient\` takes no \`schema\`.
- \`@shivaedev/github\`: \`makeApiClient\` is gone.

## 1.1.0 - 2026-12-24

### Breaking

- \`@shivaedev/errors\`: \`taxonomy.ts\` is now \`failures.ts\`.

## 1.0.0 - 2026-12-23

### Breaking

- \`@shivaedev/http\`: \`makeApiClient\` is new.
`;

updates.it(
	"an update shows the breaking changes since my-app's version that name something my-app imports, with the files",
	[
		starterPins("previous", "1.0.0"),
		createdWith010("--minimal"),
		published010,
		appCommits("calls an outside API", {
			"src/server/weather.ts": `import {
	makeApiClient,
} from "@shivaedev/http/apiClient.ts";
import type { NotFound } from "@shivaedev/errors/taxonomy.ts";
`,
		}),
		starterPins("current", "1.9.0"),
		starterAt020("is unchanged", {}),
		installedChangelog("@shivaedev/platform", CHANGELOG),
	],
	function* ({ answer, update }) {
		yield* update();

		yield* outcomes([
			[
				"answer",
				() => answer(),
				expect.stringContaining(`2 of 3 breaking changes name something this app imports. Read them, because a typecheck does not find all:
- \`@shivaedev/http\`: \`makeApiClient\` takes no \`schema\`.
  Imported in src/server/weather.ts
- \`@shivaedev/errors\`: \`taxonomy.ts\` is now \`failures.ts\`.
  Imported in src/server/weather.ts
`),
			],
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
			"package.json": (source) => source.replace(/\t\t"@shivaedev\/heavy-lock": .*\n/u, ""),
			"pnpm-workspace.copy.yaml": (source) => source.replace(/react-table": .*/u, 'react-table": 9.0.0'),
		}),
		createdWith010("--minimal"),
		published010,
		appCommits(
			"adds the github piece and one of its own, raises deploy past the next release and still pins react-table and webhooks, which nothing uses",
			{
				"package.json": (source) =>
					source.replace('"dependencies": {', '"dependencies": {\n"@shivaedev/github": "catalog:framework",\n"@acme/own": "catalog:framework",'),
				"pnpm-workspace.yaml": (source) =>
					source
						.replace('"@shivaedev/deploy": "1.0.0"', '"@shivaedev/deploy": 1.10.0')
						.replace(/"@base-ui\/react": .*\n/u, (pin) => `${pin}  "@tanstack/react-table": 9.0.0\n`)
						.concat('    # Issues live on GitHub.\n    "@shivaedev/github": 1.0.0\n    "@acme/own": 3.0.0\n    "@shivaedev/webhooks": 1.0.0\n'),
			},
		),
		starterPins("current", "1.9.0"),
		starterAt020("uses heavy-lock and has a newer Base UI", {
			"package.json": (source) => source.replace('"devDependencies": {', '"devDependencies": {\n"@shivaedev/heavy-lock": "workspace:*",'),
			"pnpm-workspace.copy.yaml": (source) => source.replace(/"@base-ui\/react": .*/u, '"@base-ui/react": 9.9.9'),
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
			["Base UI", () => file("pnpm-workspace.yaml"), expect.stringContaining('"@base-ui/react": 9.9.9')],
		]);
	},
);
