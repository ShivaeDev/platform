import { DateTime, Effect, Exit, Scope } from "effect";
import { withIsolatedDatabase } from "@shivaedev/test-sql/server/withIsolatedDatabase.ts";
import { httpVisitor } from "@shivaedev/test-story/server/httpVisitor.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { openApp } from "#test-support/appScreen.tsx";
import { startHost } from "#test-support/host.ts";
import { postgres, testDatabase } from "#test-support/postgres.ts";
import { uiScreenVerbs } from "#test-support/uiScreenVerbs.ts";

export const returningSession = storyKit({
	around: withIsolatedDatabase,
	clock: Effect.runSync(DateTime.now),
	*create() {
		const serving = yield* Scope.fork(yield* Scope.Scope);
		const host = yield* Scope.provide(startHost(), serving);
		return { alice: yield* httpVisitor(host.baseUrl), host, serving };
	},
	inspect: ({ host }) => ({ baseUrl: host.baseUrl }),
	layer: postgres,
	name: "returning session",
	runIf: testDatabase,
	stages: [],
	verbs: ({ alice, host, serving }, story) => ({
		opensApp: Effect.fn("ReturningSession.opensApp")(function* (route: string) {
			story.tell(`alice opens ${route}`);
			const page = yield* openApp({ host, route, visitor: alice });
			const verbs = uiScreenVerbs(page, story.tell);
			yield* verbs.settle();
			return { ...verbs, closes: () => page.view.unmount };
		}),
		serverStops: () => {
			story.tell("the server stops");
			return Scope.close(serving, Exit.void);
		},
	}),
});
