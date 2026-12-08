import process from "node:process";
import { fileURLToPath } from "node:url";
import * as NodeServices from "@effect/platform-node/NodeServices";
import { Effect, Redacted } from "effect";
import { runCommand } from "@shivaedev/command/runCommand.ts";
import { PostgresTestDatabase } from "@shivaedev/test-sql/server/database.ts";
import { PUBLIC_URL, secret } from "#test-support/host.ts";

export const adminCommand = Effect.fn("AdminSetup.adminCommand")(function* (email: string, password: string) {
	const database = yield* PostgresTestDatabase;
	return yield* runCommand(
		process.execPath,
		["--conditions=@shivaedev/source", fileURLToPath(new URL("../../server/admin/run.ts", import.meta.url))],
		{
			env: {
				"ADMIN_EMAIL": email,
				"ADMIN_PASSWORD": password,
				"BETTER_AUTH_SECRET": Redacted.value(secret),
				"DATABASE_URL": Redacted.value(database.url),
				PUBLIC_URL,
			},
			extendEnv: false,
		},
	).pipe(Effect.provide(NodeServices.layer));
});
