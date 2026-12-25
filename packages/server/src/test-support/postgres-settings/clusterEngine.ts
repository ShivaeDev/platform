import * as PgClient from "@effect/sql-pg/PgClient";
import { ConfigProvider, Context, Effect, Layer, Redacted } from "effect";
import { Migrator, SqlClient } from "effect/sql";
import type { PostgresSettings } from "@shivaedev/sql/postgresSettings.ts";
import { logRecorder } from "@shivaedev/test-story/server/logRecorder.ts";
import { appDatabase } from "#appDatabase.ts";
import { ownCluster } from "#test/postgres-settings/ownCluster.ts";

export interface WrittenSetting {
	readonly name: string;
	readonly setting: string;
}

function writtenSettings(sql: SqlClient.SqlClient) {
	return sql<WrittenSetting>`select name, setting from pg_file_settings where sourcefile like '%/postgresql.auto.conf' order by name`;
}

// Each story gets its own cluster because ALTER SYSTEM changes the whole cluster and outlives any database.
export const clusterEngine = Effect.fnUntraced(function* () {
	const cluster = yield* ownCluster();
	const sql = Context.get(yield* Layer.build(PgClient.layer({ url: Redacted.make(cluster) })), SqlClient.SqlClient);
	const state: {
		env: Record<string, string>;
		settings: PostgresSettings;
		settingsFileAtFirstMigration?: readonly WrittenSetting[];
	} = { env: {}, settings: {} };
	const migrations = {
		loader: Migrator.fromRecord({
			"001_observe_settings_file": SqlClient.SqlClient.use((migration) =>
				Effect.map(writtenSettings(migration), (rows) => {
					state.settingsFileAtFirstMigration = rows;
				}),
			),
		}),
	};
	const recorder = yield* logRecorder;
	return {
		liveSetting: (name: string) => Effect.map(sql<{ shown: string }>`select current_setting(${name}) as shown`, ([row]) => row?.shown),
		recorder,
		start: (port: number) => {
			const databaseUrl = new URL(cluster);
			databaseUrl.port = String(port);
			return Layer.build(
				appDatabase({ config: { databaseUrl: Redacted.make(databaseUrl.toString()) }, migrations, postgresSettings: state.settings }).pipe(
					Layer.provide(ConfigProvider.layer(ConfigProvider.fromEnv({ env: state.env }))),
					Layer.provide(recorder.layer),
				),
			).pipe(Effect.asVoid);
		},
		state,
		writtenSettings: () => writtenSettings(sql),
	};
});
