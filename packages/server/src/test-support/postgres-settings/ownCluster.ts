import * as NodeServices from "@effect/platform-node/NodeServices";
import { Config, Effect, FileSystem, Path } from "effect";
import { commandOutput } from "@shivaedev/command/runCommand.ts";

// A cloud session runs as root, which PostgreSQL refuses, so its start hook names programs that run as somebody else.
const programs = Effect.gen(function* () {
	const named = yield* Config.String("PLATFORM_LOCAL_POSTGRES_BIN_DIRECTORY").pipe(Config.withDefault(""));
	const directory = named || (yield* commandOutput("pg_config", ["--bindir"])).trim();
	const path = yield* Path.Path;
	const found = { initdb: path.join(directory, "initdb"), pgCtl: path.join(directory, "pg_ctl") };
	yield* commandOutput(found.initdb, ["--version"]);
	yield* commandOutput(found.pgCtl, ["--version"]);
	return found;
});

// Vitest reads a kit's requirement while it collects the specs, before any story runs.
export const clusterPrograms = await Effect.runPromise(
	programs.pipe(
		Effect.as({ configured: true, requirement: "install the PostgreSQL server programs" }),
		Effect.catch((error) =>
			Effect.gen(function* () {
				const requirement = `install the PostgreSQL server programs: ${error.message}`;
				if (yield* Config.String("CI").pipe(Config.withDefault(""))) {
					return yield* Effect.die(new Error(requirement));
				}
				return { configured: false, requirement };
			}),
		),
		Effect.provide(NodeServices.layer),
	),
);

export const ownCluster = Effect.fnUntraced(function* () {
	const { initdb, pgCtl } = yield* programs;
	const fs = yield* FileSystem.FileSystem;
	const path = yield* Path.Path;
	const root = yield* fs.makeTempDirectoryScoped({ prefix: "postgres-settings-story-" });
	const data = path.join(root, "data");
	yield* commandOutput(initdb, ["--pgdata", data, "--username", "postgres", "--auth=trust", "--encoding=UTF8", "--locale=C"]);
	yield* Effect.acquireRelease(
		commandOutput(pgCtl, ["start", "--wait", "--pgdata", data, "--log", path.join(root, "log"), "--options", `-h '' -k ${root}`]),
		() => commandOutput(pgCtl, ["stop", "--wait", "--pgdata", data, "--mode", "immediate"]).pipe(Effect.orDie),
	);
	yield* fs.symlink(path.join(root, ".s.PGSQL.5432"), path.join(root, ".s.PGSQL.55432"));
	const url = new URL("postgresql://postgres@localhost/postgres");
	url.searchParams.set("host", root);
	return url.toString();
});
