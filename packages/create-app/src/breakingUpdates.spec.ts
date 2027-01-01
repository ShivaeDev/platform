import { Effect } from "effect";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { updates } from "#test/updates.ts";
import { appCommits, createdWith010, installedChangelog, installedSource, published010, starterAt020, starterPins } from "#test/updateTraits.ts";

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
- \`@shivaedev/http\`: A list takes no \`onDecodeError\`.
- \`@shivaedev/build\`: A module that calls \`makeApiClient\` is generated.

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
			"src/server/forecasts.ts": 'export const forecasts = weather.list({ onDecodeError: "skip" });\n',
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
			before: "export const apiWarnings = makeApiClient({ onDecodeError, retries, schema })",
		}),
		installedSource("@shivaedev/build", "index.ts", { after: "generate()", before: "generate()" }),
	],
	function* ({ answer, update }) {
		yield* update();

		yield* outcomes([
			[
				"answer",
				() => answer(),
				expect.stringContaining(`3 of 8 breaking changes took away a name that this app still has. Start with these:
- \`@shivaedev/http\`: \`makeApiClient\` takes no \`schema\`.
  Used in src/server/weather.ts
- \`@shivaedev/server\`: A list takes the place of \`apiWarnings\`.
  Used in src/server/weather.ts
- \`@shivaedev/http\`: A list takes no \`onDecodeError\`.
  Used in src/server/forecasts.ts

1 of 8 breaking changes name nothing that can be looked up in this app, such as a step for its owner. Read them:
- \`@shivaedev/http\`: The owner moves the key into a file.

2 of 8 breaking changes are about something this app imports. Read them, because a typecheck does not find all:
- \`@shivaedev/build\`: A module that calls \`makeApiClient\` is generated.
  Imported in src/server/weather.ts
- \`@shivaedev/errors\`: \`taxonomy.ts\` is now \`failures.ts\`.
  Imported in src/server/weather.ts
`),
			],
		]);
	},
);

updates.it(
	"an update rewrites my-app's imports of what a release moved to another module and its links to Platform's guides, and names an import that is gone without a word in the changelogs",
	[
		starterPins("previous", "1.0.0"),
		createdWith010("--minimal"),
		published010,
		appCommits("calls an outside API and links to a guide of Platform", {
			"docs/weather.md": "Read [the guide](https://github.com/ShivaeDev/platform/blob/main/docs/framework/add-a-feature.md).\n",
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
			[
				"link",
				() => file("docs/weather.md"),
				"Read [the guide](https://github.com/ShivaeDev/platform/blob/main/packages/platform/docs/add-a-feature.md).\n",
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
			["breaking changes", () => answer(), expect.stringContaining("2 of 8 breaking changes are about something this app imports.")],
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
