import { Effect } from "effect";
import { docker } from "#server/docker.ts";
import { LocalPostgresError } from "#server/LocalPostgresError.ts";
import { PostgresCommandError } from "#server/PostgresCommandError.ts";
import type { CommandOptions } from "#server/runCommand.ts";

export const POSTGRES_IMAGE = "postgres:18.6-alpine@sha256:77f585114c32fbca283dc835b0596f4e52b51b4c6662d7810b2f4084f60a1873";
const CONTAINER = "development-postgres";

const requirePinnedImage = Effect.fn("LocalPostgres.requirePinnedImage")(function* (container: string, options?: CommandOptions) {
	if ((yield* docker(["inspect", "--format", "{{.Config.Image}}", container], options)) !== POSTGRES_IMAGE) {
		return yield* new LocalPostgresError({
			message: "The shared PostgreSQL container uses a different image. Preserve its volume and upgrade it explicitly.",
		});
	}
});

export const sqlInContainer = Effect.fn("LocalPostgres.sqlInContainer")(function* (url: URL, args: readonly string[], options: CommandOptions) {
	const id = yield* docker(["ps", "--filter", "publish=55432", "--format", "{{.ID}}"], options);
	if (!id || id.includes("\n")) {
		return yield* new PostgresCommandError({ command: "psql", message: "Install psql or start the shared PostgreSQL service with Docker." });
	}
	yield* requirePinnedImage(id, options);
	const inside = new URL(url);
	inside.hostname = "127.0.0.1";
	inside.port = "5432";
	return yield* docker(["exec", "--env", "PGPASSWORD", id, "psql", ...args, "--dbname", inside.toString()], options);
});

export const startContainer = Effect.fn("LocalPostgres.startContainer")(function* () {
	yield* docker(["info"]);
	const existing = yield* docker(["container", "ls", "--all", "--filter", `name=^/${CONTAINER}$`, "--format", "{{.ID}}"]);
	if (existing) {
		yield* requirePinnedImage(CONTAINER);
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
