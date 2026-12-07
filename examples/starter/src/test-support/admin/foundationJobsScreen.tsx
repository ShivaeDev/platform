import { layerWebSocketConstructor } from "@effect/platform-node/NodeWS";
import { DateTime, Effect } from "effect";
import { JobsView } from "@shivaedev/admin/client/JobsView.ts";
import { activityScreenSignal, clientActivity } from "@shivaedev/contract/clientActivity.ts";
import { makeClient } from "@shivaedev/contract/makeClient.ts";
import { mintUser } from "@shivaedev/test-kits/identity/adapters/betterAuth.ts";
import { withIsolatedDatabase } from "@shivaedev/test-sql/server/withIsolatedDatabase.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { foundation } from "#admin/foundation.ts";
import { AppAuth } from "#server/AppAuth.ts";
import { startHost } from "#test-support/host.ts";
import { postgres, testDatabase } from "#test-support/postgres.ts";
import { acquireScreen, type ScreenSurface, screenView } from "#test-support/screenState.ts";
import { uiScreenVerbs } from "#test-support/uiScreenVerbs.ts";

export const foundationJobsScreen = storyKit({
	around: withIsolatedDatabase,
	clock: Effect.runSync(DateTime.now),
	*create() {
		const host = yield* startHost();
		const { headers } = yield* mintUser(AppAuth, host, "operator", { role: "admin" });
		const client = makeClient(
			{ jobs: foundation.JobsPage.contract },
			{
				headers: { cookie: headers.get("cookie") ?? "", origin: host.origin },
				url: `${host.baseUrl}/rpc`,
				webSocketConstructor: layerWebSocketConstructor,
			},
		);
		const surface: ScreenSurface = { activity: (settled) => activityScreenSignal(clientActivity(client), settled), view: undefined };
		return { client, surface };
	},
	inspect: ({ surface }) => ({ text: surface.view?.container.textContent }),
	layer: postgres,
	name: "foundation jobs screen",
	runIf: testDatabase,
	stages: ["screen"],
	verbs: ({ surface }, story) => ({
		...uiScreenVerbs(surface, story.tell),
		queueFilter: () => Effect.sync(() => [...screenView(surface).container.querySelectorAll("select option")].map(({ textContent }) => textContent)),
	}),
});

export const foundationJobsOpen = foundationJobsScreen.trait("screen", "an admin opens Jobs administration", function* ({ client, surface }) {
	const view = yield* acquireScreen(surface);
	yield* Effect.promise(() => view.render(<JobsView api={client.api.jobs} queues={foundation.queues.map(({ name }) => name)} />));
});
