import * as NodeServices from "@effect/platform-node/NodeServices";
import { Clock, Config, Effect } from "effect";
import { dockerEnvironment } from "@shivaedev/local-postgres/server/dockerEnvironment.ts";
import { LOCAL_SERVER, localPostgres } from "@shivaedev/local-postgres/server/localPostgres.ts";
import { postgresTestUrl } from "@shivaedev/test-sql/server/adapters/postgresTestUrl.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { newSessionSettings, prepareTestServer, TEST_SERVER_SETTINGS } from "#ci/prepareTestServer.ts";

const SERVER = `${LOCAL_SERVER}/postgres`;
const SETTINGS = Object.keys(TEST_SERVER_SETTINGS);
const NAMES = SETTINGS.map((name) => `'${name}'`).join(", ");
const server = postgresTestUrl("TEST_DATABASE_URL");
const inCi = Effect.runSync(Config.String("CI").pipe(Config.withDefault(""))) !== "";

const sql = Effect.fn("TestServerStory.sql")(function* (query: string) {
	return yield* localPostgres(yield* dockerEnvironment).sql(SERVER, query);
});

// PostgreSQL applies a reload in its own time, so the engine's wait for new sessions runs on the real clock.
function onPostgresTime<A, E, R>(effect: Effect.Effect<A, E, R>) {
	return Effect.provideService(effect, Clock.Clock, Clock.Clock.defaultValue());
}

const restore = Effect.fn("TestServerStory.restore")(function* (written: string) {
	const saved = written.split("\n");
	for (const name of SETTINGS) {
		const value = saved.find((line) => line.startsWith(`${name}=`))?.slice(name.length + 1);
		yield* sql(value === undefined ? `ALTER SYSTEM RESET ${name}` : `ALTER SYSTEM SET ${name} = '${value}'`);
	}
	yield* sql("SELECT pg_reload_conf()");
});

export const preparedServer = storyKit({
	*create() {
		// ALTER SYSTEM changes the whole shared service, so the story afterwards puts back what postgresql.auto.conf held.
		yield* Effect.acquireRelease(
			sql(`SELECT name || '=' || setting FROM pg_file_settings WHERE sourcefile LIKE '%/postgresql.auto.conf' AND name IN (${NAMES})`),
			(written) => Effect.orDie(restore(written)),
		);
		return {};
	},
	layer: NodeServices.layer,
	name: "CI test server",
	runIf: server.configured
		? { configured: inCi, requirement: "run it in CI, because a developer's server holds databases that must survive a power cut" }
		: server,
	stages: ["service"],
	verbs: (_, story) => ({
		newSessionSettings,
		prepareServer: () => {
			story.tell("CI prepares its test server");
			return Effect.asVoid(onPostgresTime(prepareTestServer()));
		},
	}),
});
