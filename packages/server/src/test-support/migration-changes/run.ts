import process from "node:process";
import { fileURLToPath } from "node:url";
import * as NodeServices from "@effect/platform-node/NodeServices";
import { Effect, Redacted } from "effect";
import { runCommand } from "@shivaedev/command/runCommand.ts";

export const runMigrationChanges = Effect.fnUntraced(function* (url: Redacted.Redacted, table: string, mode: "migrate" | "rollback") {
	const { exitCode } = yield* runCommand(
		process.execPath,
		["--conditions=@shivaedev/source", fileURLToPath(new URL("./process.ts", import.meta.url))],
		{
			env: { "DATABASE_URL": Redacted.value(url), "MIGRATION_MODE": mode, "MIGRATION_NOTES_TABLE": table },
			extendEnv: true,
			inherit: true,
		},
	);
	return exitCode;
}, Effect.provide(NodeServices.layer));
