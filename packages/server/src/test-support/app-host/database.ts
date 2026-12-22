import { Effect, Layer, Redacted } from "effect";
import { Migrator } from "effect/sql";
import { SessionPolicy } from "@shivaedev/identity/server/SessionPolicy.ts";
import { disconnectProxy } from "@shivaedev/test-sql/server/disconnectProxy.ts";
import { appDatabase, appHost } from "#appDatabase.ts";
import { rpcHandlers } from "#rpcHandlers.ts";
import { Api, feature, handlers, sessions } from "#test/app-host/fixture.ts";
import { Ping } from "#test/app-host/ping.ts";
import { databaseOf } from "#test/app-host/state.ts";
import { postgresHost } from "#test/app-host/story.ts";

export const postgresFeature = postgresHost.trait("configured", "PostgreSQL migrations precede the fixture feature", function* (state) {
	const destination = Redacted.value(databaseOf(state).url);
	const table = "greetings";
	const ledger = `${table}_migrations`;
	const { loader, services } = feature(table, state.lifecycle);
	state.env.DATABASE_URL = destination;
	state.env.PORT = "0";
	const { port: _port, ...config } = state.config;
	state.config = config;
	state.build = () =>
		appHost({
			postgresSettings: {},
			...(state.assets === undefined ? {} : { assets: state.assets }),
			config: state.config,
			group: Api,
			handlers,
			migrations: { loader, table: ledger },
			routes: state.routes,
			services,
			sessions: Layer.succeed(SessionPolicy, sessions(state.lookups)),
		});
});
export function databaseHealth(source: "migrations" | "services") {
	return postgresHost.trait("configured", `health uses PostgreSQL from ${source}`, function* (state) {
		const destination = Redacted.value(databaseOf(state).url);
		const proxy = yield* disconnectProxy(destination);
		state.proxy = proxy;
		const config = { ...state.config, databaseUrl: Redacted.make(proxy.url) };
		const migrations = { loader: Migrator.fromRecord({}) };
		function build() {
			const options = {
				config,
				group: Ping,
				handlers: rpcHandlers(Ping, { ping: () => Effect.succeed("pong") }),
				...(state.assets === undefined ? {} : { assets: state.assets }),
				sessions: Layer.succeed(SessionPolicy, sessions(state.lookups)),
			};
			return source === "migrations"
				? appHost({ postgresSettings: {}, ...options, migrations })
				: appHost({ ...options, services: appDatabase({ config, migrations, postgresSettings: {} }) });
		}
		state.build = build;
	});
}
