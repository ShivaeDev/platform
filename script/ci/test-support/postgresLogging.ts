import * as NodeServices from "@effect/platform-node/NodeServices";
import { Clock, Effect } from "effect";
import { dockerEnvironment } from "@shivaedev/local-postgres/server/dockerEnvironment.ts";
import { LOCAL_SERVER, localPostgres } from "@shivaedev/local-postgres/server/localPostgres.ts";
import { postgresTestUrl } from "@shivaedev/test-sql/server/adapters/postgresTestUrl.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { enablePostgresLogging, newSessionLogSettings, POSTGRES_LOG_SETTINGS, untilNewSessionsShow } from "#ci/postgresLogging.ts";

const SERVER = `${LOCAL_SERVER}/postgres`;
const NAMES = POSTGRES_LOG_SETTINGS.map((name) => `'${name}'`).join(", ");

const sql = Effect.fn("PostgresLoggingStory.sql")(function* (query: string) {
	return yield* localPostgres(yield* dockerEnvironment).sql(SERVER, query);
});

// PostgreSQL applies a reload in its own time, so the engine's wait for new sessions runs on the real clock.
function onPostgresTime<A, E, R>(effect: Effect.Effect<A, E, R>) {
	return Effect.provideService(effect, Clock.Clock, Clock.Clock.defaultValue());
}

const restore = Effect.fn("PostgresLoggingStory.restore")(function* (written: string) {
	const saved = written.split("\n");
	for (const name of POSTGRES_LOG_SETTINGS) {
		const value = saved.find((line) => line.startsWith(`${name}=`))?.slice(name.length + 1);
		yield* sql(value === undefined ? `ALTER SYSTEM RESET ${name}` : `ALTER SYSTEM SET ${name} = '${value}'`);
	}
	yield* sql("SELECT pg_reload_conf()");
});

export const postgresLogging = storyKit({
	*create() {
		// ALTER SYSTEM changes the whole shared service, so each story puts back what postgresql.auto.conf held.
		yield* Effect.acquireRelease(
			sql(`SELECT name || '=' || setting FROM pg_file_settings WHERE sourcefile LIKE '%/postgresql.auto.conf' AND name IN (${NAMES})`),
			(written) => Effect.orDie(restore(written)),
		);
		return {};
	},
	layer: NodeServices.layer,
	name: "CI PostgreSQL logging",
	runIf: postgresTestUrl("TEST_DATABASE_URL").configured,
	stages: ["service"],
	verbs: (_, story) => ({
		enableLogging: () => {
			story.tell("CI enables PostgreSQL logging");
			return Effect.asVoid(onPostgresTime(enablePostgresLogging()));
		},
		newSessionLogSettings,
	}),
});

export const loggingOff = postgresLogging.trait(
	"service",
	"the shared PostgreSQL logs no checkpoints, connections, disconnections or lock waits",
	Effect.fn("PostgresLoggingStory.turnLoggingOff")(function* () {
		for (const name of POSTGRES_LOG_SETTINGS) {
			yield* sql(`ALTER SYSTEM SET ${name} = off`);
		}
		yield* sql("SELECT pg_reload_conf()");
		yield* onPostgresTime(untilNewSessionsShow("off"));
	}),
);
