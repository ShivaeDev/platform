const INLINE_PATH =
	'import * as NodePath from "@effect/platform-node/NodePath";\nimport { Effect, Path } from "effect";\nexport const joined = Effect.gen(function* () {\n\tconst { join } = yield* Path.Path.pipe(Effect.provide(NodePath.layer));\n\treturn join("a", "b");\n});\n';

export const rejectedInlineProvides = [
	{
		code: INLINE_PATH,
		message:
			"Path.Path is built from NodePath.layer inline, so the code hides that it needs Path.Path and no caller can supply another. Yield Path.Path from the environment and provide NodePath.layer once at the program's composition root, beside the other platform layers.",
		name: "a Path tag piped into Effect.provide of NodePath.layer",
	},
	{
		code: 'import { NodeServices } from "@effect/platform-node";\nimport { Effect, FileSystem } from "effect";\nexport const files = Effect.provide(FileSystem.FileSystem, NodeServices.layer);\n',
		message:
			"FileSystem.FileSystem is built from NodeServices.layer inline, so the code hides that it needs FileSystem.FileSystem and no caller can supply another. Yield FileSystem.FileSystem from the environment and provide NodeServices.layer once at the program's composition root, beside the other platform layers.",
		name: "a FileSystem tag given to Effect.provide with the barrel's NodeServices.layer",
	},
	{
		code: 'import * as BunChildProcessSpawner from "@effect/platform-bun/BunChildProcessSpawner";\nimport { Effect, pipe } from "effect";\nimport { ChildProcessSpawner } from "effect/process";\nexport const spawner = pipe(ChildProcessSpawner.ChildProcessSpawner, Effect.provide(BunChildProcessSpawner.layer));\n',
		message:
			"ChildProcessSpawner.ChildProcessSpawner is built from BunChildProcessSpawner.layer inline, so the code hides that it needs ChildProcessSpawner.ChildProcessSpawner and no caller can supply another. Yield ChildProcessSpawner.ChildProcessSpawner from the environment and provide BunChildProcessSpawner.layer once at the program's composition root, beside the other platform layers.",
		name: "a ChildProcessSpawner tag piped through effect's pipe into a Bun layer",
	},
];

export const acceptedInlineProvides = [
	{
		code: 'import * as NodePath from "@effect/platform-node/NodePath";\nimport { Effect, Path } from "effect";\nexport const joined = Effect.gen(function* () {\n\tconst { join } = yield* Path.Path;\n\treturn join("a", "b");\n});\nexport const program = joined.pipe(Effect.provide(NodePath.layer));\n',
		name: "a layer provided to a whole program",
	},
	{
		code: 'import * as NodeServices from "@effect/platform-node/NodeServices";\nimport { Effect } from "effect";\nimport { loadMigrationsIn } from "./loadMigrationsIn.ts";\nexport const migrationsIn = (directory: string) => ({ loader: loadMigrationsIn(directory).pipe(Effect.provide(NodeServices.layer)) });\n',
		name: "a layer provided to a call's result at a deliberate boundary",
	},
	{
		code: 'import * as NodePath from "@effect/platform-node/NodePath";\nimport { Effect, Path } from "effect";\nexport const here = Path.Path.pipe(Effect.flatMap((path) => path.fromFileUrl(new URL(import.meta.url))), Effect.provide(NodePath.layer));\n',
		name: "a tag that does more than read the service before the layer is provided",
	},
];

const TOP_LEVEL_RUN_MAIN =
	'import * as NodePath from "@effect/platform-node/NodePath";\nimport * as NodeRuntime from "@effect/platform-node/NodeRuntime";\nimport { Effect, Path } from "effect";\nNodeRuntime.runMain(Effect.gen(function* () {\n\tconst { join } = yield* Path.Path.pipe(Effect.provide(NodePath.layer));\n\tyield* Effect.log(join("a", "b"));\n}));\n';

export const exemptInlineProvides = [
	{ content: INLINE_PATH, name: "an entry module named cli.ts", path: "src/cli.ts" },
	{ content: TOP_LEVEL_RUN_MAIN, name: "a module that runs runMain at its top level", path: "src/start.ts" },
	{ content: INLINE_PATH, name: "an adapters/ module", path: "src/adapters/joined.ts" },
	{ content: INLINE_PATH, name: "a test-support/ kit", path: "src/test-support/joined.ts" },
	{ content: INLINE_PATH, name: "a test", path: "src/joined.test.ts" },
];
