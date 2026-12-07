import * as NodeRuntime from "@effect/platform-node/NodeRuntime";
import * as NodeServices from "@effect/platform-node/NodeServices";
import { Effect, Schedule } from "effect";
import { dockerEnvironment } from "@shivaedev/local-postgres/server/dockerEnvironment.ts";
import { LOCAL_SERVER, localPostgres } from "@shivaedev/local-postgres/server/localPostgres.ts";
import { CiFailure } from "#ci/Failure.ts";

// These name the session that holds up a server-wide barrier, such as the one every DROP DATABASE waits on.
export const POSTGRES_LOG_SETTINGS = ["log_checkpoints", "log_connections", "log_disconnections", "log_lock_waits"] as const;

const SERVER = `${LOCAL_SERVER}/postgres`;

const sql = Effect.fn("Ci.sql")(function* (query: string) {
	return yield* localPostgres(yield* dockerEnvironment).sql(SERVER, query);
});

export const newSessionLogSettings = Effect.fn("Ci.newSessionLogSettings")(function* () {
	const names = POSTGRES_LOG_SETTINGS.map((name) => `'${name}'`).join(", ");
	return yield* sql(`SELECT string_agg(name || '=' || setting, ' ' ORDER BY name) FROM pg_settings WHERE name IN (${names})`);
});

// The postmaster applies pg_reload_conf() asynchronously, and only sessions that start afterwards see the change.
export const untilNewSessionsShow = Effect.fn("Ci.untilNewSessionsShow")(function* (value: string) {
	const wanted = POSTGRES_LOG_SETTINGS.map((name) => `${name}=${value}`).join(" ");
	return yield* newSessionLogSettings().pipe(
		Effect.filterOrFail(
			(shown) => shown === wanted,
			(shown) => new CiFailure({ message: `PostgreSQL logs with ${shown}, expected ${wanted}` }),
		),
		Effect.retry({ schedule: Schedule.spaced("100 millis"), times: 50, while: (error) => error._tag === "CiFailure" }),
	);
});

export const enablePostgresLogging = Effect.fn("Ci.enablePostgresLogging")(function* () {
	for (const name of POSTGRES_LOG_SETTINGS) {
		yield* sql(`ALTER SYSTEM SET ${name} = on`);
	}
	yield* sql("SELECT pg_reload_conf()");
	return yield* untilNewSessionsShow("on");
});

if (import.meta.main) {
	NodeRuntime.runMain(
		enablePostgresLogging().pipe(
			Effect.tap((shown) => Effect.log(`PostgreSQL logs with ${shown}`)),
			Effect.provide(NodeServices.layer),
		),
	);
}
