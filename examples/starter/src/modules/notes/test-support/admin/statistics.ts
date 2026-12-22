import { DateTime, Effect } from "effect";
import { makeClient } from "@shivaedev/contract/makeClient.ts";
import { withIsolatedDatabase } from "@shivaedev/test-sql/server/withIsolatedDatabase.ts";
import { answered } from "@shivaedev/test-story/server/answers.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import type { AppAccess } from "#AppAccess.ts";
import { StatisticsPage } from "#modules/notes/admin/StatisticsPage.ts";
import { notesRequests } from "#modules/notes/test-support/requests.ts";
import { openApp } from "#test-support/appScreen.tsx";
import { startHost } from "#test-support/host.ts";
import { postgres, testDatabase } from "#test-support/postgres.ts";
import { signedInVisitor } from "#test-support/signedInVisitor.ts";
import { uiScreenVerbs } from "#test-support/uiScreenVerbs.ts";

export const noteStatistics = storyKit({
	around: withIsolatedDatabase,
	clock: Effect.runSync(DateTime.now),
	*create() {
		return { host: yield* startHost() };
	},
	inspect: ({ host }) => ({ baseUrl: host.baseUrl }),
	layer: postgres,
	name: "note statistics",
	runIf: testDatabase,
	stages: ["notes"],
	verbs: ({ host }, story) => ({
		opensAs: Effect.fn("NoteStatistics.opensAs")(function* (role: typeof AppAccess.Role.Type, route: string) {
			story.tell(`carol, who has the ${role} role, opens ${route}`);
			const carol = yield* signedInVisitor(host, "carol", role);
			const page = yield* openApp({ host, route, visitor: carol });
			const screen = uiScreenVerbs(page, story.tell);
			yield* screen.settle();
			return {
				...screen,
				asksServerForStatistics: Effect.fn("NoteStatistics.asksServerForStatistics")(function* () {
					const client = yield* makeClient({ statistics: StatisticsPage.contract }, { protocol: carol.protocol }).client;
					return yield* answered(client["admin.notes.statistics"]());
				}),
				statistics: () =>
					Effect.sync(() =>
						[...page.view.container.querySelectorAll("dt")].map((label) => `${label.textContent}: ${label.nextSibling?.textContent}`),
					),
			};
		}),
	}),
});

export function noteOf(name: string, title: string) {
	return noteStatistics.trait("notes", `${name} has the note ${JSON.stringify(title)}`, function* ({ host }) {
		const notes = yield* notesRequests(yield* signedInVisitor(host, name));
		yield* notes(name, () => undefined).create(title);
	});
}
