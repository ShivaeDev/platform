import * as PgClient from "@effect/sql-pg/PgClient";
import { Config, Effect, Option, Schema } from "effect";
import { SqlClient } from "effect/sql";
import { databaseAddress } from "#databaseAddress.ts";
import { readSql } from "#readSql.ts";

export type PostgresSettings = Readonly<Record<string, string>>;

const Setting = Schema.Struct({
	context: Schema.String,
	pendingRestart: Schema.Boolean,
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
	function read(name: string) {
		return readSql(
			Setting,
		)`select setting, current_setting(name) as shown, context, pending_restart as "pendingRestart" from pg_settings where name = ${name}`;
	}
	const changed: Array<{ name: string; live: string; wanted: string; restart: boolean }> = [];
	for (const [name, wanted] of Object.entries(settings)) {
		let live = "unavailable";
		yield* Effect.gen(function* () {
			const [current] = yield* read(name);
			if (current === undefined) {
				return yield* Effect.logWarning("PostgreSQL setting is unknown", { live, setting: name, wanted });
			}
			live = current.shown;
			if ([current.setting, live].includes(wanted)) {
				return;
			}
			yield* sql.unsafe(`ALTER SYSTEM SET "${name.replaceAll('"', '""')}" = '${wanted.replaceAll("'", "''")}'`).unprepared;
			changed.push({ live, name, restart: current.context === "postmaster", wanted });
		}).pipe(Effect.catch((error) => Effect.logWarning("Could not apply PostgreSQL setting", { error, live, setting: name, wanted })));
	}
	if (changed.length === 0) {
		return;
	}
	yield* sql`select pg_reload_conf()`.pipe(
		Effect.andThen(
			Effect.forEach(changed, (change) =>
				Effect.gen(function* () {
					const [current] = yield* read(change.name);
					// Reload signals are asynchronous; postmaster settings written above already require a restart.
					if (current?.pendingRestart || change.restart) {
						yield* Effect.logWarning("PostgreSQL setting pending restart", { setting: change.name, wanted: change.wanted });
					}
				}),
			),
		),
		Effect.catch((error) =>
			Effect.forEach(changed, ({ name, live, wanted }) =>
				Effect.logWarning("Could not reload PostgreSQL setting", { error, live, setting: name, wanted }),
			),
		),
	);
});
