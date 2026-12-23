import { fence } from "#imports/fence.ts";
import { external, modules, workspace } from "#imports/fences/selectors.ts";
import { importFences } from "#rules/imports/fences.ts";
import { qualityInstalled, repositoryHas, repositoryLinks, repositoryShows, ruleStory } from "#test/ruleStory.ts";
import { assertThat } from "#testing/assertThat.ts";

const GAME = {
	".gitignore": "node_modules/\npackages/game/src/generated/\n",
	"node_modules/@types/hast/index.d.ts": "export interface Root {}\n",
	"node_modules/@types/hast/package.json": '{ "name": "@types/hast" }',
	"node_modules/better-auth/index.js": "export const signIn = 1;\n",
	"node_modules/better-auth/package.json": '{ "name": "better-auth", "exports": "./index.js" }',
	"package.json": '{ "name": "game-repository", "private": true, "type": "module" }',
	"packages/cms/package.json": '{ "name": "@demo/cms", "exports": { "./*": "./src/*" } }',
	"packages/cms/src/edit.ts": `import { readFile } from "fs/promises"; // reported
import stats from "virtual:build-stats";

export const edit = [readFile, stats];
`,
	"packages/cms/test/fixtures/draft.ts": "export const draft = 1;\n",
	"packages/cms/test/fixtures/package.json": '{ "name": "@demo/draft" }',
	"packages/example/package.json": '{ "name": "@demo/example" }',
	"packages/example/quality.fences.config.ts": 'throw new Error("Not a member of the workspace.");\n',
	"packages/example/src/main.ts": `import { readFile } from "node:fs/promises";

export const main = readFile;
`,
	"packages/game/package.json": '{ "name": "@demo/game", "type": "module", "imports": { "#auth": "better-auth", "#*": "./src/*" } }',
	"packages/game/quality.fences.config.ts": `import { fence } from "@shivaedev/quality/imports/fence.ts";
import { anything, external, files, folders, modules, packages, scopes, anyOf, workspace } from "@shivaedev/quality/imports/fences/selectors.ts";

const game = folders("packages/game/src").except(files("packages/game/src/admin.ts"));

export default [
	fence("game-never-reaches-cms")
		.because("The game ships to players; the CMS is for contributors.")
		.from(game)
		.mayNotReach(packages("cms"))
		.demonstratedBy({
			illegal: ["packages/game/src/run.ts", "packages/simulation/src/step.ts", "packages/cms/src/edit.ts"],
			legal: ["packages/game/src/run.ts", "packages/simulation/src/step.ts"],
		}),
	fence("game-needs-no-auth")
		.because("Players need no account.")
		.from(packages("@demo/game"))
		.mayNotImport(anyOf(modules("better-auth", "hast"), scopes("@trpc")))
		.demonstratedBy({
			illegal: ["packages/game/src/play.ts", external("better-auth/client")],
			legal: ["packages/game/src/play.ts", external("effect")],
		}),
	fence("simulation-stands-alone")
		.because("The simulation also runs in the worker.")
		.from(packages("simulation"))
		.mayNotImport(anyOf(workspace.except(packages("simulation", "cms")), anything.except(workspace, modules("effect"))))
		.demonstratedBy({
			illegal: ["packages/simulation/src/step.ts", external("virtual:build-stats")],
			legal: ["packages/simulation/src/step.ts", external("effect")],
		}),
];
`,
	"packages/game/src/admin.ts": `import { edit } from "@demo/cms/edit.ts";

export const admin = edit;
`,
	"packages/game/src/generated/drafts.ts": `import { draft } from "../../../cms/test/fixtures/draft.ts";

export const drafts = draft;
`,
	"packages/game/src/hash.ts": `import type { Options } from "better-auth/types"; // reported: Imports better-auth/types across the fence "game-needs-no-auth": Players need no account.
import type { Root } from "hast"; // reported: Imports hast across
import { signIn } from "#auth"; // reported: Imports #auth (better-auth) across
import { http } from "@trpc/server/http"; // reported: Imports @trpc/server/http across
import { Effect } from "effect";

export const hash = (options: Options, root: Root) => Effect.succeed([options, root, signIn, http]);
`,
	"packages/game/src/play.test.ts": `import { edit } from "@demo/cms/edit.ts";

export const played = edit;
`,
	"packages/game/src/play.ts": `import { edit } from "@demo/cms/edit.ts"; // reported: Reaches packages/cms/src/edit.ts through packages/game/src/play.ts -> packages/cms/src/edit.ts across the fence "game-never-reaches-cms": The game ships to players; the CMS is for contributors.
import type { edit as Edit } from "@demo/cms/edit.ts";
import type { run } from "#run.ts";
import { drafts } from "#generated/drafts.ts"; // reported: Reaches packages/cms/test/fixtures/draft.ts through packages/game/src/play.ts -> packages/game/src/generated/drafts.ts -> packages/cms/test/fixtures/draft.ts across

export const play = [edit, drafts] as unknown as typeof run | typeof Edit;
`,
	"packages/game/src/run.ts": `import { step } from "@demo/simulation/step.ts"; // reported: Reaches packages/cms/src/edit.ts through packages/game/src/run.ts -> packages/simulation/src/step.ts -> packages/cms/src/edit.ts across

export const run = step;
`,
	"packages/game/worlds/package.json": '{ "name": "@demo/worlds" }',
	"packages/game/worlds/src/editor.ts": `import { signIn } from "better-auth/client";

export const editor = signIn;
`,
	"packages/simulation/package.json": '{ "name": "@demo/simulation", "exports": { "./*": "./src/*" } }',
	"packages/simulation/src/env.d.ts": 'declare module "virtual:build-stats";\n',
	"packages/simulation/src/step.ts": `import { edit } from "@demo/cms/edit.ts";
import { play } from "@demo/game/play.ts"; // reported
import stats from "virtual:build-stats"; // reported: Imports virtual:build-stats across the fence "simulation-stands-alone"

export const step = [edit, play, stats];
`,
	"pnpm-workspace.yaml": "packages:\n  - packages/*\n  - packages/game/worlds\n  - '!packages/example'\n",
};

const nothingTouchesTheDisk = fence("nothing-touches-the-disk")
	.because("Every package also runs in the browser.")
	.from(workspace)
	.mayNotImport(modules("fs"))
	.demonstratedBy({
		illegal: ["packages/cms/src/edit.ts", external("fs")],
		legal: ["packages/cms/src/edit.ts", external("node:path")],
	});

ruleStory.it(
	"no import crosses a boundary that the repository declares, and whoever meets it reads why it is there",
	[
		repositoryShows(GAME),
		qualityInstalled(),
		repositoryLinks("node_modules/@demo/cms", "../../packages/cms"),
		repositoryLinks("node_modules/@demo/game", "../../packages/game"),
		repositoryLinks("node_modules/@demo/simulation", "../../packages/simulation"),
	],
	function* ({ check, marked }) {
		yield* check(importFences, { fences: [nothingTouchesTheDisk] });

		yield* assertThat(yield* marked(), (actual) => actual.toEqual(GAME));
	},
);

ruleStory.it(
	"a boundary that would not protect what its author means is refused with everything that is wrong",
	[
		repositoryHas(
			{ content: '{ "name": "game-repository", "private": true, "workspaces": { "packages": ["packages/*"] } }', path: "package.json" },
			{ content: '{ "name": "@demo/cms" }', path: "packages/cms/package.json" },
			{ content: "export const edit = 1;\n", path: "packages/cms/src/edit.ts" },
			{ content: '{ "name": "@demo/game" }', path: "packages/game/package.json" },
			{ content: "export const play = 1;\n", path: "packages/game/src/play.ts" },
			{
				content: `import { fence } from "@shivaedev/quality/imports/fence.ts";
import { anyOf, external, files, folders, modules, packages, scopes, workspace } from "@shivaedev/quality/imports/fences/selectors.ts";

const examples = {
	illegal: ["packages/game/src/play.ts", "packages/cms/src/edit.ts"],
	legal: ["packages/game/src/play.ts", external("node:path")],
};
const game = folders("packages/game/src");

export default [
	fence("misspelled")
		.because("The game ships to players.")
		.from(folders("packages/gaem/src").except(files("packages/game/src/plya.ts")))
		.mayNotImport(anyOf(packages("gmae"), modules("node:fs/promises", "react-dom/server", "@trpc/server", "@trpc"), scopes("@demo/cms")))
		.demonstratedBy(examples),
	fence("moved")
		.because("The game ships to players.")
		.from(game)
		.mayNotImport(scopes("@trpc"))
		.demonstratedBy({ illegal: ["packages/game/src/play.ts", "packages/cms/src/old.ts"], legal: ["packages/game/src/old.ts", external("effect")] }),
	fence("game-keeps-out-of-cms").because("The game ships to players.").from(game).mayNotImport(packages("cms")).demonstratedBy(examples),
	fence("game-is-a-leaf").because("The game ships to players.").from(game).mayNotReach(workspace.except(game)).demonstratedBy(examples),
	fence("backwards")
		.because("The game ships to players.")
		.from(game)
		.mayNotImport(modules("effect"))
		.demonstratedBy({ illegal: ["packages/game/src/play.ts", external("react")], legal: ["packages/game/src/play.ts", external("effect")] }),
	fence("backwards").because("The game ships to players.").from(game).mayNotImport(scopes("@trpc")).demonstratedBy(examples),
];
`,
				path: "packages/game/quality.fences.config.ts",
			},
		),
		qualityInstalled(),
	],
	function* ({ checkOutcome, failureMessage, writes }) {
		yield* assertThat(yield* checkOutcome(importFences, []), (actual) => actual.toBe("failed"));
		yield* assertThat(yield* failureMessage(), (actual) =>
			actual.toContain(`the fence policy is invalid:
  - fence "misspelled": folders("packages/gaem/src") holds no checked file
  - fence "misspelled": files("packages/game/src/plya.ts") is no checked file
  - fence "misspelled": packages("gmae") is no workspace package
  - fence "misspelled": modules("react-dom/server") is no package name
  - fence "misspelled": modules("@trpc") is no package name
  - fence "misspelled": scopes("@demo/cms") is no scope such as "@types"
  - fence "moved": the illegal example names "packages/cms/src/old.ts", which is no checked file
  - fence "moved": the legal example names "packages/game/src/old.ts", which is no checked file
  - fence "game-keeps-out-of-cms": the illegal example packages/game/src/play.ts -> packages/cms/src/edit.ts must cross this fence alone, and crosses game-keeps-out-of-cms, game-is-a-leaf
  - fence "game-is-a-leaf": the illegal example packages/game/src/play.ts -> packages/cms/src/edit.ts must cross this fence alone, and crosses game-keeps-out-of-cms, game-is-a-leaf
  - fence "backwards": the illegal example packages/game/src/play.ts -> react must cross this fence alone, and crosses none
  - fence "backwards": the legal example packages/game/src/play.ts -> effect crosses backwards
  - fence "backwards": an earlier fence has this name
`),
		);

		yield* writes({ content: "export const fences = [];\n", path: "quality.fences.config.ts" });
		yield* assertThat(yield* checkOutcome(importFences, []), (actual) => actual.toBe("failed"));
		yield* assertThat(yield* failureMessage(), (actual) => actual.toContain(" quality.fences.config.ts is invalid:\n  - Expected array"));
	},
);
