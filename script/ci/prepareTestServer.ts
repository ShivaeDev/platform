import * as NodeRuntime from "@effect/platform-node/NodeRuntime";
import * as NodeServices from "@effect/platform-node/NodeServices";
import { Effect, Schedule } from "effect";
import { dockerEnvironment } from "@shivaedev/local-postgres/server/dockerEnvironment.ts";
import { LOCAL_SERVER, localPostgres } from "@shivaedev/local-postgres/server/localPostgres.ts";
import { CiFailure } from "#ci/Failure.ts";

// The log settings name the session that holds up a server-wide barrier, such as the one every DROP DATABASE waits on.
// CI throws the server away, so its data need not survive a power cut: a checkpoint that waits for the disk stops every test of the shard.
export const TEST_SERVER_SETTINGS = {
	fsync: "off",
	"full_page_writes": "off",
	"log_checkpoints": "on",
	"log_connections": "on",
	"log_disconnections": "on",
	"log_lock_waits": "on",
	"synchronous_commit": "off",
} as const;

const SERVER = `${LOCAL_SERVER}/postgres`;
const NAMES = Object.keys(TEST_SERVER_SETTINGS);
const WANTED = Object.entries(TEST_SERVER_SETTINGS)
	.map(([name, value]) => `${name}=${value}`)
	.join(" ");

const sql = Effect.fn("Ci.sql")(function* (query: string) {
	return yield* localPostgres(yield* dockerEnvironment).sql(SERVER, query);
});

export const newSessionSettings = Effect.fn("Ci.newSessionSettings")(function* () {
	const names = NAMES.map((name) => `'${name}'`).join(", ");
	return yield* sql(`SELECT string_agg(name || '=' || setting, ' ' ORDER BY name COLLATE "C") FROM pg_settings WHERE name IN (${names})`);
});

// The postmaster applies pg_reload_conf() asynchronously, and only sessions that start afterwards see the change.
const untilNewSessionsShowThem = Effect.fn("Ci.untilNewSessionsShowThem")(function* () {
	return yield* newSessionSettings().pipe(
		Effect.filterOrFail(
			(shown) => shown === WANTED,
			(shown) => new CiFailure({ message: `PostgreSQL runs with ${shown}, expected ${WANTED}` }),
		),
		Effect.retry({ schedule: Schedule.spaced("100 millis"), times: 50, while: (error) => error._tag === "CiFailure" }),
	);
});

export const prepareTestServer = Effect.fn("Ci.prepareTestServer")(function* () {
	for (const [name, value] of Object.entries(TEST_SERVER_SETTINGS)) {
		yield* sql(`ALTER SYSTEM SET ${name} = ${value}`);
	}
	yield* sql("SELECT pg_reload_conf()");
	return yield* untilNewSessionsShowThem();
});

if (import.meta.main) {
	NodeRuntime.runMain(
		prepareTestServer().pipe(
			Effect.tap((shown) => Effect.log(`PostgreSQL runs with ${shown}`)),
			Effect.provide(NodeServices.layer),
		),
	);
}
