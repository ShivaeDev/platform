import { ConfigProvider, Context, Effect, Layer, Logger, Option, type Redacted, Schema } from "effect";
import { Migrator, SqlClient } from "effect/sql";
import type { PostgresSettings } from "@shivaedev/sql/postgresSettings.ts";
import { PostgresTestDatabase } from "@shivaedev/test-sql/server/database.ts";
import { appDatabase } from "#appDatabase.ts";

const SettingFields = Schema.Struct({ live: Schema.String, setting: Schema.String, wanted: Schema.String });
const settingFields = Schema.decodeUnknownOption(SettingFields);

export interface SettingWarning extends Schema.Schema.Type<typeof SettingFields> {
	readonly message: unknown;
}

export const settingsEngine = Effect.fnUntraced(function* () {
	const database = yield* PostgresTestDatabase;
	const sql = yield* SqlClient.SqlClient;
	const state: {
		databaseUrl: Redacted.Redacted<string>;
		env: Record<string, string>;
		settings: PostgresSettings;
		warnings: SettingWarning[];
	} = {
		databaseUrl: database.url,
		env: {},
		settings: {},
		warnings: [],
	};
	const migrations = { loader: Migrator.fromRecord({}) };
	const recorder = Logger.make(({ logLevel, message }) => {
		const [text, fields] = Array.isArray(message) ? message : [message];
		const decoded = settingFields(fields);
		if (logLevel === "Warn" && Option.isSome(decoded)) {
			state.warnings.push({ ...decoded.value, message: text });
		}
	});
	function read(name: string) {
		return sql<{ "pending_restart": boolean; setting: string }>`select setting, pending_restart from pg_settings where name = ${name}`;
	}
	return {
		read,
		start: Effect.fnUntraced(function* () {
			const context = yield* Layer.build(
				appDatabase({ config: { databaseUrl: state.databaseUrl }, migrations, postgresSettings: state.settings }).pipe(
					Layer.provide(ConfigProvider.layer(ConfigProvider.fromEnv({ env: state.env }))),
					Layer.provide(Logger.layer([recorder])),
				),
			);
			return yield* Context.get(context, SqlClient.SqlClient)`select 1 as answer`;
		}),
		state,
	};
});
