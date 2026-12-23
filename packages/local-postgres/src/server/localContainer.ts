import { Effect } from "effect";
import { docker } from "#server/docker.ts";
import { PostgresCommandError } from "#server/PostgresCommandError.ts";
import type { CommandOptions } from "#server/runCommand.ts";

const POSTGRES_IMAGE = "postgres:18.7-alpine3.23@sha256:339a86bf416979bb4d3d2e30a1f9e096e7302564faff4151b804cf53463059d5";
const CONTAINER = "development-postgres";

export const sqlInContainer = Effect.fn("LocalPostgres.sqlInContainer")(function* (url: URL, args: readonly string[], options: CommandOptions) {
	const id = yield* docker(["ps", "--filter", "publish=55432", "--format", "{{.ID}}"], options);
	if (!id || id.includes("\n")) {
		return yield* new PostgresCommandError({ command: "psql", message: "Install psql or start the shared PostgreSQL service with Docker." });
	}
	const inside = new URL(url);
	inside.hostname = "127.0.0.1";
	inside.port = "5432";
	return yield* docker(["exec", "--env", "PGPASSWORD", id, "psql", ...args, "--dbname", inside.toString()], options);
});

export const startContainer = Effect.fn("LocalPostgres.startContainer")(function* () {
	yield* docker(["info"]);
	const existing = yield* docker(["container", "ls", "--all", "--filter", `name=^/${CONTAINER}$`, "--format", "{{.ID}}"]);
	if (existing) {
		yield* docker(["start", CONTAINER]);
	} else {
		yield* docker([
			"run",
			"--detach",
			"--name",
			CONTAINER,
			"--publish",
			"127.0.0.1:55432:5432",
			"--env",
			"POSTGRES_USER=postgres",
			"--env",
			"POSTGRES_PASSWORD=postgres",
			"--env",
			"POSTGRES_INITDB_ARGS=--set max_connections=500",
			"--mount",
			"type=volume,src=development-postgres,dst=/var/lib/postgresql",
			POSTGRES_IMAGE,
		]);
	}
});
