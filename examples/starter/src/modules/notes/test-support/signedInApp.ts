import { DateTime, Effect } from "effect";
import { mintUser } from "@shivaedev/test-kits/identity/adapters/betterAuth.ts";
import { withIsolatedDatabase } from "@shivaedev/test-sql/server/withIsolatedDatabase.ts";
import { act } from "@shivaedev/test-story/client/adapters/react.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { notes } from "#modules/notes/model.ts";
import { notesHttp } from "#modules/notes/test-support/http.ts";
import { screenActions } from "#modules/notes/test-support/screenActions.ts";
import { screenObservations } from "#modules/notes/test-support/screenObservations.ts";
import { AppAuth } from "#server/AppAuth.ts";
import { appScreen } from "#test-support/appScreen.tsx";
import { startHost } from "#test-support/host.ts";
import { postgres, testDatabase } from "#test-support/postgres.ts";
import { uiScreenVerbs } from "#test-support/uiScreenVerbs.ts";

export const signedInApp = storyKit({
	around: withIsolatedDatabase,
	clock: Effect.runSync(DateTime.now),
	*create() {
		const host = yield* startHost();
		const bob = yield* mintUser(AppAuth, host, "bob");
		const bobClient = yield* notesHttp(host.baseUrl, bob.headers.get("cookie") ?? "", host.origin);
		const screen = yield* appScreen({ account: yield* mintUser(AppAuth, host, "alice"), host, route: "/" });
		return { ...screen, bob, bobClient };
	},
	inspect: ({ history, view }) => ({ route: history.location.pathname, text: view.container.textContent }),
	layer: postgres,
	name: "signed-in app",
	runIf: testDatabase,
	stages: [],
	verbs: (engine, story) => ({
		...screenActions(engine, story.tell),
		...screenObservations(engine),
		...uiScreenVerbs(engine, story.tell),
		bobAddsNote: (title: string) => {
			story.tell(`bob adds ${JSON.stringify(title)} from another client`);
			return act(engine.bobClient["notes.create"]({ title }));
		},
		listKey: (name: "alice" | "bob") => notes.bucket.userId(name === "alice" ? engine.account.user.id : engine.bob.user.id),
		// alice's screen applies the pushed hint while the story waits, so the wait runs inside React's act.
		waitsForHint: () => Effect.map(engine.observed.watchHints(), ({ next }) => ({ next: act(next) })),
	}),
});
