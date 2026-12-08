import { Effect } from "effect";
import { rewriteCommand } from "@shivaedev/test-kits/process/adapters/commands.ts";
import { runCommand } from "#server/runCommand.ts";
import { containerReady } from "#test/containerReady.ts";
import { postgres } from "#test/postgres.ts";

export const olderPostgres = postgres.trait(
	"machine",
	"a private PostgreSQL 17 container answers host psql, and Docker runs no other command",
	function* (engine) {
		const container = yield* Effect.acquireRelease(
			runCommand("docker", ["run", "--detach", "--rm", "--env", "POSTGRES_PASSWORD=postgres", "postgres:17-alpine"]),
			(id) => runCommand("docker", ["rm", "--force", id]).pipe(Effect.orDie),
		);
		yield* containerReady(container);
		engine.hostPsql = true;
		engine.mode = "real";
		engine.hostClient = (command) => {
			const redirected = [...command.args];
			const index = redirected.indexOf("--dbname") + 1;
			const url = new URL(String(redirected[index]));
			url.port = "5432";
			redirected[index] = url.toString();
			return rewriteCommand(command, { args: ["exec", container, "psql", ...redirected], command: "docker" });
		};
	},
);
