import { Effect, Redacted } from "effect";
import { Migrator } from "effect/sql";
import { appDatabase } from "#appDatabase.ts";
import { appHost } from "#appHost.ts";
import { rpcHandlers } from "#rpcHandlers.ts";
import { databaseIdentity } from "#test/app-host/databaseVerbs.ts";
import { Ping } from "#test/app-host/ping.ts";
import { databaseOf } from "#test/app-host/state.ts";
import { postgresHost } from "#test/app-host/story.ts";

export const addressInParameters = postgresHost.trait(
	"configured",
	"DATABASE_URL names a server that does not exist, and its parameters name the real one",
	(state) => {
		const url = new URL(Redacted.value(databaseOf(state).url));
		url.searchParams.set("host", "127.0.0.1");
		url.searchParams.set("port", url.port);
		url.hostname = "unused.invalid";
		url.port = "1";
		state.env.DATABASE_URL = url.toString();
		function build() {
			return appHost({
				config: state.config,
				group: Ping,
				handlers: rpcHandlers(Ping, { ping: () => databaseIdentity.pipe(Effect.map(JSON.stringify), Effect.orDie) }),
				policy: "loopback",
				services: appDatabase({ migrations: { loader: Migrator.fromRecord({}) }, postgresSettings: {} }),
			});
		}
		state.build = build;
	},
);
