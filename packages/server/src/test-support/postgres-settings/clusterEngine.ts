import * as PgClient from "@effect/sql-pg/PgClient";
import { ConfigProvider, Context, Effect, FileSystem, Layer, Logger, Path, Redacted } from "effect";
import { Migrator, SqlClient } from "effect/sql";
import { appPostgres } from "@shivaedev/local-postgres/server/appPostgres.ts";
import type { PostgresSettings } from "@shivaedev/sql/postgresSettings.ts";
import { appDatabase } from "#appDatabase.ts";
import { type SettingWarning, settingWarningRecorder } from "#test/postgres-settings/warnings.ts";

export interface WrittenSetting {
	readonly name: string;
	readonly setting: string;
}

function writtenSettings(sql: SqlClient.SqlClient) {
	return sql<WrittenSetting>`select name, setting from pg_file_settings where sourcefile like '%/postgresql.auto.conf' order by name`;
}

// Each story gets its own cluster because ALTER SYSTEM changes the whole cluster and outlives any database.
export const clusterEngine = Effect.fnUntraced(function* () {
	const fs = yield* FileSystem.FileSystem;
	const path = yield* Path.Path;
	const root = yield* fs.makeTempDirectoryScoped({ prefix: "postgres-settings-story-" });
	const cluster = yield* appPostgres({ dataDirectory: path.join(root, "data") });
	const databaseUrl = Redacted.make(cluster.connectionUrl);
	const sql = Context.get(yield* Layer.build(PgClient.layer({ url: databaseUrl })), SqlClient.SqlClient);
	const state: {
		env: Record<string, string>;
		settings: PostgresSettings;
		settingsFileAtFirstMigration?: readonly WrittenSetting[];
		warnings: SettingWarning[];
	} = { env: {}, settings: {}, warnings: [] };
	const migrations = {
		loader: Migrator.fromRecord({
			"001_observe_settings_file": SqlClient.SqlClient.use((migration) =>
				Effect.map(writtenSettings(migration), (rows) => {
					state.settingsFileAtFirstMigration = rows;
				}),
			),
		}),
	};
	const recorder = settingWarningRecorder(state.warnings);
	return {
		liveSetting: (name: string) =>
			Effect.map(sql<{ setting: string; unit: string | null }>`select setting, unit from pg_settings where name = ${name}`, ([row]) =>
				row === undefined ? undefined : `${row.setting}${row.unit === null ? "" : ` ${row.unit}`}`,
			),
		start: () =>
			Layer.build(
				appDatabase({ config: { databaseUrl }, migrations, postgresSettings: state.settings }).pipe(
					Layer.provide(ConfigProvider.layer(ConfigProvider.fromEnv({ env: state.env }))),
					Layer.provide(Logger.layer([recorder])),
				),
			).pipe(Effect.asVoid),
		state,
		writtenSettings: () => writtenSettings(sql),
	};
});
