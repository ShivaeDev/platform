import { Effect, Redacted } from "effect";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { host } from "#test/app-host/story.ts";
import { notesApp } from "#test/notes-app/story.ts";
import { addressInParameters, signedIn, traced } from "#test/notes-app/traits.ts";
import { testDatabase } from "#test/postgres.ts";

for (const [offers, hears] of [
	["TLS", "a TLS handshake"],
	["no TLS", "nothing"],
] as const) {
	host.it(
		`with sslmode=require, a database server that offers ${offers} hears ${hears} from the host after its offer, and never plain text`,
		[],
		function* ({ databaseHears }) {
			expect(yield* databaseHears(offers)).toBe(hears);
		},
	);
}

notesApp.it(
	"the host reaches the server that the parameters of DATABASE_URL name, its SQL spans name that server too, and nothing shows the URL or its credentials",
	[addressInParameters, signedIn("alice"), traced()],
	function* ({ leaks, reads, spans, stops }) {
		const url = new URL(Redacted.value(testDatabase.url));

		expect(yield* reads("alice", "theme")).toBe("alice's theme is not chosen");
		yield* stops();

		yield* outcomes([
			[
				"the server its SQL spans name",
				() =>
					Effect.map(spans(), (all) => {
						const asked = all
							.map(({ attributes }) => attributes)
							.filter((attributes) => "db.system.name" in attributes && "server.address" in attributes);
						return new Set(asked.map((attributes) => `${attributes["server.address"]}:${attributes["server.port"]}`));
					}),
				new Set([url.host]),
			],
			["leaks", () => leaks("unused.invalid", `${url.username}:${url.password}`), []],
		]);
	},
);
