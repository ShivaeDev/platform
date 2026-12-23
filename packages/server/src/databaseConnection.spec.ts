import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { addressInParameters } from "#test/app-host/addressInParameters.ts";
import { nativeTracing } from "#test/app-host/nativeTracing.ts";
import { requiresTls } from "#test/app-host/requiresTls.ts";
import { host, postgresHost } from "#test/app-host/story.ts";

for (const [offers, hears] of [
	["TLS", "a TLS handshake"],
	["no TLS", "nothing"],
] as const) {
	host.it(
		`with sslmode=require, a database server that offers ${offers} hears ${hears} from the host after its offer, and never plain text`,
		[requiresTls(offers)],
		function* ({ databaseHeard }) {
			expect(yield* databaseHeard()).toBe(hears);
		},
	);
}

postgresHost.it(
	"the host reaches the server that the parameters of DATABASE_URL name, its SQL spans name that server too, and nothing shows the URL or its credentials",
	[addressInParameters, nativeTracing],
	function* ({ databasePort, queryThroughHost, referenceConnection, sqlSpanDestination, sqlSpanSecrets }) {
		const reached = yield* queryThroughHost();

		yield* outcomes([
			["the server the host reached", reached, { rows: yield* referenceConnection(), url: "redacted" }],
			["the server its SQL spans name", () => sqlSpanDestination(), { address: "127.0.0.1", port: yield* databasePort() }],
			["the secrets in its spans", () => sqlSpanSecrets(), []],
		]);
	},
);
