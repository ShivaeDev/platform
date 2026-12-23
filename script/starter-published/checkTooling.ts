import { Config, Effect, FileSystem, Path } from "effect";
import { command, requireThat } from "#package-check/io.ts";
import { requireStoriesRan } from "#starter-published/requireStoriesRan.ts";
import { runStarter } from "#starter-published/run.ts";

const probed = Effect.fn("Published.probed")(function* () {
	const fs = yield* FileSystem.FileSystem;
	const path = yield* Path.Path;
	const probe = yield* fs.makeTempDirectoryScoped({ prefix: "starter-tooling-" });
	const options = yield* Config.String("NODE_OPTIONS").pipe(Config.withDefault(""));
	const fixtures = yield* path.fromFileUrl(new URL("./fixtures/", import.meta.url));
	const preload = path.join(probe, "lock-probe.mjs");
	yield* fs.copyFile(path.join(fixtures, "lock-probe.mjs.txt"), preload);
	const preloadUrl = yield* path.toFileUrl(preload);
	const environment = {
		"CI": "",
		"HEAVY_PROCESS_LOCK": path.join(probe, "heavy.lock"),
		"HEAVY_PROCESS_LOCK_ID": "",
		"NODE_OPTIONS": `${options} --import=${preloadUrl.href}`,
		"TOOLING_PROBE_DIR": probe,
	};
	return { environment, fixtures, probe };
});

export const checkTooling = Effect.fn("Published.checkTooling")(function* (cwd: string, database: string) {
	const fs = yield* FileSystem.FileSystem;
	const path = yield* Path.Path;
	const { environment, probe } = yield* probed();
	yield* runStarter(cwd, database, environment);
	yield* requireStoriesRan(path.join(cwd, "test-results/tests.junit.xml"), "The generated app's PostgreSQL and HTTP stories must run without skips.");
	for (const script of ["lint", "typecheck"]) {
		yield* requireThat(yield* fs.exists(path.join(probe, `${script}.json`)), `Generated app: ${script} did not run the lock probe.`);
	}
}, Effect.scoped);

export const checkRerun = Effect.fn("Published.checkRerun")(function* (cwd: string) {
	const fs = yield* FileSystem.FileSystem;
	const path = yield* Path.Path;
	const { environment, fixtures } = yield* probed();
	const fixture = path.join(cwd, "src/tooling.spec.ts");
	const env = Object.entries(environment).map(([name, value]) => `${name}=${value}`);
	yield* Effect.acquireUseRelease(
		fs.copyFile(path.join(fixtures, "rerun.spec.ts.txt"), fixture),
		() =>
			Effect.gen(function* () {
				yield* Effect.log("Generated app: checking pnpm test holds the lock and reruns a failed test in a fresh process.");
				// The lock works only outside CI, and there a second attempt has to be asked for.
				yield* command(cwd, "env", [...env, "pnpm", "run", "test", "src/tooling.spec.ts", "--maxWorkers=1", "--reruns", "1"]);
				const report = yield* fs.readFileString(path.join(cwd, "test-results/flaky-tests.json"));
				yield* requireThat(report.includes("Generated app test must rerun"), "Generated app: missing recovered test in flaky-tests.json.");
			}),
		() => fs.remove(fixture).pipe(Effect.orDie),
	);
}, Effect.scoped);
