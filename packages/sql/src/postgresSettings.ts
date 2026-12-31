import * as PgClient from "@effect/sql-pg/PgClient";
import { Config, Effect, Option, Result, Schema } from "effect";
import { SqlClient } from "effect/sql";
import { databaseAddress } from "#databaseAddress.ts";
import { readSql } from "#readSql.ts";

export type PostgresSettings = Readonly<Record<string, string>>;

const Setting = Schema.Struct({
	context: Schema.String,
	setting: Schema.String,
	shown: Schema.String,
});

export const applyPostgresSettings = Effect.fn("Sql.applyPostgresSettings")(function* (settings: PostgresSettings) {
	const replica = yield* Config.String("RAILWAY_REPLICA_ID").pipe(Config.withDefault(""));
	const client = yield* Effect.serviceOption(PgClient.PgClient);
	if (replica === "" || Option.isNone(client)) {
		return;
	}
	const config = client.value.config;
	const address = config.url === undefined ? config : { ...config, ...databaseAddress(config.url) };
	// Port 55432 belongs to shared development PostgreSQL, even in a shell with Railway variables.
	if (address.port === 55_432) {
		return;
	}
	const sql = yield* SqlClient.SqlClient;
	const written: { live: string; restart: boolean; setting: string; wanted: string }[] = [];
	for (const [setting, wanted] of Object.entries(settings)) {
		let live = "unavailable";
		yield* Effect.gen(function* () {
			const [current] = yield* readSql(Setting)`select setting, current_setting(name) as shown, context from pg_settings where name = ${setting}`;
			if (current === undefined) {
				return yield* Effect.logWarning("PostgreSQL setting is unknown", { live, setting, wanted });
			}
			live = current.shown;
			if ([current.setting, live].includes(wanted)) {
				return;
			}
			yield* sql.unsafe(`ALTER SYSTEM SET "${setting.replaceAll('"', '""')}" = '${wanted.replaceAll("'", "''")}'`).unprepared;
			written.push({ live, restart: current.context === "postmaster", setting, wanted });
		}).pipe(Effect.catch((error) => Effect.logWarning("Could not apply PostgreSQL setting", { error, live, setting, wanted })));
	}
	if (written.length === 0) {
		return;
	}
	const reloaded = yield* Effect.result(sql`select pg_reload_conf()`);
	for (const { live, restart, setting, wanted } of written) {
		if (Result.isFailure(reloaded)) {
			yield* Effect.logWarning("Could not reload PostgreSQL setting", { error: reloaded.failure, live, setting, wanted });
		} else if (restart) {
			yield* Effect.logWarning("PostgreSQL setting pending restart", { setting, wanted });
		}
	}
});
