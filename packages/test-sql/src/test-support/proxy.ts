import * as PgClient from "@effect/sql-pg/PgClient";
import { Effect, Redacted } from "effect";
import * as Reactivity from "effect/reactivity/Reactivity";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { disconnectProxy } from "#server/disconnectProxy.ts";
import { adminUrl, testDatabase } from "#test/postgres.ts";

export const proxy = storyKit({
	clock: "test",
	*create() {
		const url = new URL(Redacted.value(adminUrl));
		url.searchParams.set("host", url.hostname);
		url.searchParams.set("port", url.port || "5432");
		url.hostname = "unused.invalid";
		url.port = "1";
		const peer = yield* disconnectProxy(url.toString());
		return { peer, sql: yield* PgClient.makeClient({ url: Redacted.make(peer.url) }) };
	},
	layer: Reactivity.layer,
	name: "PostgreSQL fault proxy",
	runIf: testDatabase,
	stages: [],
	verbs: ({ peer, sql }, story) => ({
		query: () => {
			story.tell("the application queries PostgreSQL");
			return sql`select 42`.values.pipe(
				Effect.catchTag("SqlError", (error) => (error.reason._tag === "ConnectionError" ? Effect.succeed("connection failed") : Effect.fail(error))),
			);
		},
		refuse: () => {
			story.tell("the proxy cuts the connections and refuses new ones");
			return Effect.sync(() => peer.setReachable(false));
		},
	}),
});
