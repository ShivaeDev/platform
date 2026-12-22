import { ConfigProvider, Context, Effect, Layer, type Redacted } from "effect";
import { Migrator, SqlClient } from "effect/sql";
import type { PostgresSettings } from "@shivaedev/sql/postgresSettings.ts";
import { PostgresTestDatabase } from "@shivaedev/test-sql/server/database.ts";
import { logRecorder } from "@shivaedev/test-story/server/logRecorder.ts";
import { appDatabase } from "#appDatabase.ts";

export const settingsEngine = Effect.fnUntraced(function* () {
	const database = yield* PostgresTestDatabase;
	const sql = yield* SqlClient.SqlClient;
	const state: {
		env: Record<string, string>;
		settings: PostgresSettings;
		readonly url: Redacted.Redacted<string>;
	} = {
		env: {},
		settings: {},
		url: database.url,
	};
	const migrations = { loader: Migrator.fromRecord({}) };
	const recorder = yield* logRecorder;
	function read(name: string) {
		return sql<{ "pending_restart": boolean; setting: string }>`select setting, pending_restart from pg_settings where name = ${name}`;
	}
	return {
		read,
		recorder,
		start: Effect.fnUntraced(function* (databaseUrl: Redacted.Redacted<string>) {
			const context = yield* Layer.build(
				appDatabase({ config: { databaseUrl }, migrations, postgresSettings: state.settings }).pipe(
					Layer.provide(ConfigProvider.layer(ConfigProvider.fromEnv({ env: state.env }))),
					Layer.provide(recorder.layer),
				),
			);
			return yield* Context.get(context, SqlClient.SqlClient)`select 1 as answer`;
		}),
		state,
	};
});
