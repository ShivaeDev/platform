import { Array as Arr } from "effect";
import type { SeedFile } from "#testing/adapters/tree.ts";

const RUNTIME_READS = [
	"Effect.runSync(Clock.currentTimeMillis)",
	'Effect.runSync(Config.string("TOKEN"))',
	"Effect.runSync(Random.next)",
	"Effect.runPromise(Clock.currentTimeMillis)",
	"Effect.runFork(Random.next)",
	'Effect.runSync(Config.string("TOKEN").pipe(Effect.orDie))',
	"Effect.runSync(Effect.gen(function* () { return yield* Clock.currentTimeMillis; }))",
	"Clock.currentTimeMillis.pipe(Effect.runSync)",
	'Config.string("TOKEN").pipe(Effect.orDie, Effect.runSync)',
	"Random.next.pipe(Effect.runPromise)",
	"clock.currentTimeMillisUnsafe()",
	"clock.currentTimeMillisUnsafe",
	"crypto.randomUUID()",
	"crypto.randomBytes(16)",
	"randomUUID()",
	"randomBytes(16)",
	"globalThis.crypto.randomUUID()",
	"globalThis.crypto.randomBytes(16)",
	"performance.now()",
	"process.argv",
	"process.cwd()",
	"process.exit(1)",
	"(process.exitCode = 1)",
	"globalThis.process.exitCode",
	"globalThis.process.env.TOKEN",
	"setTimeout(work, 1)",
	"queueMicrotask(work)",
	"globalThis.setTimeout(work, 1)",
	"globalThis.queueMicrotask(work)",
	"setInterval(work, 1)",
	"window.requestAnimationFrame(work)",
	"crypto.getRandomValues(bytes)",
	"globalThis.crypto.getRandomValues(bytes)",
];

const SCHEDULERS = [
	"setInterval(work, 1)",
	"clearInterval(handle)",
	"clearTimeout(handle)",
	"requestAnimationFrame(work)",
	"cancelAnimationFrame(handle)",
	"requestIdleCallback(work)",
	"cancelIdleCallback(handle)",
].flatMap((call) => [call, `globalThis.${call}`, `window.${call}`]);

const IMPORTS = ['import * as crypto from "node:crypto";', 'import { randomUUID, randomBytes } from "node:crypto";'];

const CODE = [...RUNTIME_READS, ...SCHEDULERS].map((expression) => `void ${expression};`);

const ALWAYS_REFUSED = [
	"Date.now();",
	"new Date();",
	"Math.random();",
	'console.log("message");',
	"void process.env;",
	'void process["env"];',
	"void process?.env;",
];

function ending(path: string, ...lines: readonly string[]): SeedFile {
	return { content: `${[...IMPORTS, ...CODE, ...lines].join("\n")}\n`, path };
}

function refused(path: string, code: readonly string[], ...lines: readonly string[]) {
	return [{ content: `${[...IMPORTS, ...code, ...lines].join("\n")}\n`, path }, code.map((_, index) => index + IMPORTS.length + 1)] as const;
}

// For every line it refuses, the plugin searches the whole file, so one file with all of them takes seconds.
const PARTS = Arr.chunksOf(CODE, 10);
const FEW = CODE.slice(0, 3);

// Each entry pairs a file with the lines on which the preset refuses it.
export const ambientCode: ReadonlyArray<readonly [file: SeedFile, refused: readonly number[]]> = [
	...PARTS.map((part, index) => refused(`src/core${index}.ts`, part)),
	refused("src/client.ts", FEW),
	refused("src/helper.ts", FEW, "export function start() { NodeRuntime.runMain(program); }"),
	refused("src/myadapters/near.ts", FEW),
	refused("src/test-supports/near.ts", FEW),
	[ending("src/nested/adapters/bridge.ts"), []],
	[ending("src/test-support/fixture.ts"), []],
	[ending("src/cli.ts"), []],
	[ending("src/nested/main.ts"), []],
	[ending("src/client/main.tsx"), []],
	[ending("src/client/entry.tsx"), []],
	[ending("src/task-cli.ts"), []],
	[ending("tools/tool.config.ts"), []],
	[ending("src/fixture.spec.ts"), []],
	[ending("src/fixture.test.ts"), []],
	[ending("src/bootstrap.ts", "NodeRuntime.runMain(program);"), []],
	[ending("src/start.ts", "program.pipe(NodeRuntime.runMain);"), []],
	[ending("src/attempt.ts", "if (fileURLToPath(import.meta.url) === process.argv[1]) start();"), []],
	[ending("src/guarded.ts", "if (import.meta.main) start();"), []],
	...["src/adapters/clock.ts", "src/clock.ts", "src/clock-cli.ts"].map(
		(path) => [{ content: `${ALWAYS_REFUSED.join("\n")}\n`, path }, ALWAYS_REFUSED.map((_, index) => index + 1)] as const,
	),
	[
		{
			content: [
				"void Effect.gen(function* () {",
				"const random = yield* SecureRandom.SecureRandom;",
				"yield* random.randomBytes(16);",
				"yield* Clock.currentTimeMillis;",
				'yield* Config.string("TOKEN");',
				"yield* Random.next;",
				"yield* Effect.sleep(1);",
				"const process = yield* spawner.spawn(command);",
				"yield* process.exitCode;",
				"yield* Effect.sync(() => 1);",
				"});",
				"void Effect.runSync(Effect.succeed(1));",
			].join("\n"),
			path: "src/services.ts",
		},
		[],
	],
];
