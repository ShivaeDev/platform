import { Redacted } from "effect";
import { Migrator } from "effect/sql";
import { appDatabase } from "#appDatabase.ts";
import { appHost } from "#appHost.ts";
import { serverOffersTls } from "#test/app-host/connectionSecurity.ts";
import { Ping, pingHandlers } from "#test/app-host/ping.ts";
import { databaseOf } from "#test/app-host/state.ts";
import { postgresHost } from "#test/app-host/story.ts";

export const requiresTls = postgresHost.trait("configured", "DATABASE_URL asks for sslmode=require", function* (state) {
	const url = new URL(Redacted.value(databaseOf(state).url));
	url.searchParams.set("sslmode", "require");
	const applicationName = "host_tls";
	state.applicationName = applicationName;
	state.expectBootFailure = !(yield* serverOffersTls(state));
	function build() {
		return appHost({
			config: { host: "127.0.0.1", port: 0 },
			group: Ping,
			handlers: pingHandlers,
			policy: "loopback",
			services: appDatabase({
				config: { applicationName, databaseUrl: Redacted.make(url.toString()) },
				migrations: { loader: Migrator.fromRecord({}) },
				postgresSettings: {},
			}),
		});
	}
	state.build = build;
});
