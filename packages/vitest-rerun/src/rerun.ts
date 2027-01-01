import { Config, Console, Effect, FileSystem, Path, Record } from "effect";
import { runCommand } from "@shivaedev/command/runCommand.ts";
import { nodeInvocation } from "#adapters/nodeInvocation.ts";
import type { RerunOptions } from "#adapters/options.ts";
import { readSnapshot } from "#adapters/snapshotFile.ts";
import { reportPaths } from "#reportPaths.ts";
import { snapshotPath } from "#snapshot.ts";
import { whatToRepeat } from "#whatToRepeat.ts";

// The Vitest CLI sets these before it loads the config; createVitest does not, and Vite would choose development for NODE_ENV.
const CLI_ENVIRONMENT = { "NODE_ENV": "test", "TEST": "true", "VITEST": "true" };

const spawnAttempt = Effect.fn("VitestRerun.spawnAttempt")(function* (options: RerunOptions, scratch: string, attempt: number) {
	const path = yield* Path.Path;
	const attemptModule = yield* path.fromFileUrl(new URL(import.meta.resolve("#attempt.ts"))).pipe(Effect.orDie);
	const { execArgv, execPath } = yield* nodeInvocation;
	// No NODE_COMPILE_CACHE: a stopping worker writes an empty cache before it answers, which takes seconds, and Vitest warns that it did not stop.
	const env = yield* Effect.orDie(Config.all(Record.map(CLI_ENVIRONMENT, (value, name) => Config.String(name).pipe(Config.withDefault(value)))));
	return yield* runCommand(execPath, [...execArgv, attemptModule, String(attempt), scratch, options.outputDir, ...options.vitestArgs], {
		cwd: options.cwd,
		env,
		extendEnv: true,
		inherit: true,
		interactive: true,
	}).pipe(Effect.map((result) => result.exitCode));
});

const inCi = Config.String("CI").pipe(
	Config.withDefault(""),
	Effect.map((ci) => ci !== ""),
	Effect.orDie,
);

export const rerun = Effect.fn("VitestRerun.rerun")(function* (options: RerunOptions) {
	const fs = yield* FileSystem.FileSystem;
	const ci = yield* inCi;
	const reruns = options.reruns ?? (ci ? 1 : 0);
	yield* fs.makeDirectory(options.outputDir, { recursive: true });
	yield* Effect.forEach(Object.values(reportPaths(options.outputDir)), (path) => fs.remove(path, { force: true }));
	const scratch = yield* fs.makeTempDirectoryScoped({ prefix: "vitest-rerun-" });
	let attempt = 1;
	let code = yield* spawnAttempt(options, scratch, attempt);
	while (attempt <= reruns && (yield* fs.exists(snapshotPath(scratch, attempt)))) {
		attempt += 1;
		code = yield* spawnAttempt(options, scratch, attempt);
	}
	const failed = snapshotPath(scratch, attempt);
	if (!ci && (yield* fs.exists(failed))) {
		yield* Console.error(whatToRepeat((yield* readSnapshot(failed)).files, options.cwd));
	}
	return code;
}, Effect.scoped);
