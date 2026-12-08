import * as NodeCrypto from "@effect/platform-node/NodeCrypto";
import * as NodeRuntime from "@effect/platform-node/NodeRuntime";
import { Config, Effect, Layer } from "effect";
import { postgresTestUrl } from "@shivaedev/test-sql/server/adapters/postgresTestUrl.ts";
import { appDatabase } from "#appDatabase.ts";
import { migrationChangesLoader } from "#test/migration-changes/loader.ts";

NodeRuntime.runMain(
	Effect.gen(function* () {
		const databaseUrl = postgresTestUrl("DATABASE_URL").url;
		const table = yield* Config.String("MIGRATION_NOTES_TABLE");
		const mode = yield* Config.String("MIGRATION_MODE");
		yield* Layer.build(
			appDatabase({
				config: { changes: { channel: table }, databaseUrl },
				migrations: { loader: migrationChangesLoader(table, mode === "rollback" ? "rollback" : "migrate"), table: `${table}_ledger` },
				postgresSettings: {},
			}),
		);
	}).pipe(Effect.scoped, Effect.provide(NodeCrypto.layer)),
);
