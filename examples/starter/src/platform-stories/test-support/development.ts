import { DateTime, Effect, Queue, Stream } from "effect";
import { mintUser } from "@shivaedev/test-kits/identity/adapters/betterAuth.ts";
import { withIsolatedDatabase } from "@shivaedev/test-sql/server/withIsolatedDatabase.ts";
import { httpVisitor } from "@shivaedev/test-story/server/httpVisitor.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { notesRequests } from "#modules/notes/test-support/requests.ts";
import { developmentServer } from "#platform-stories/test-support/developmentServer.ts";
import { liveNotes } from "#platform-stories/test-support/liveNotes.ts";
import { AppAuth } from "#server/AppAuth.ts";
import { startHost } from "#test-support/host.ts";
import { postgres, testDatabase } from "#test-support/postgres.ts";

export const development = storyKit({
	around: withIsolatedDatabase,
	clock: Effect.runSync(DateTime.now),
	*create() {
		const host = yield* startHost();
		const { url } = yield* developmentServer(host.baseUrl);
		const { cookies } = yield* mintUser(AppAuth, { origin: url }, "alice");
		const alice = yield* httpVisitor(url);
		yield* alice.seedCookies(cookies);
		return { alice, live: yield* liveNotes(alice), notes: yield* notesRequests(alice), url };
	},
	inspect: ({ url }) => ({ url }),
	layer: postgres,
	name: "development server",
	runIf: testDatabase,
	stages: [],
	verbs: ({ alice, live, notes }, story) => ({
		alicesNotes: notes("alice", story.tell),
		opensHerList: Effect.fn("DevelopmentStory.opensHerList")(function* () {
			story.tell("alice keeps her notes list open");
			const lists = yield* Stream.toQueue(live.list, { capacity: "unbounded" });
			return { nextList: () => Queue.take(lists) };
		}),
		servedPage: Effect.fn("DevelopmentStory.servedPage")(function* (path: string) {
			story.tell(`alice's browser asks for ${path}`);
			const response = yield* alice.request(path, { headers: { accept: "text/html" } });
			const html = yield* Effect.promise(() => response.text());
			return html.includes('src="/@vite/client"') && html.includes('id="root"') ? "the app, with hot reload" : `HTTP ${response.status}: ${html}`;
		}),
	}),
});
