import { Layer, Redacted } from "effect";
import { SessionPolicy } from "@shivaedev/identity/server/SessionPolicy.ts";
import { appHost } from "#appDatabase.ts";
import { Api, feature, handlers, sessions } from "#test/app-host/fixture.ts";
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
