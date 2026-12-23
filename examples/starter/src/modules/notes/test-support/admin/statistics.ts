import { DateTime, Effect } from "effect";
import { makeClient } from "@shivaedev/contract/makeClient.ts";
import { answered } from "@shivaedev/test-story/server/answers.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import type { AppAccess } from "#AppAccess.ts";
import { Statistics } from "#generated/modules/notes/admin/Statistics.ts";
import { notesRequests } from "#modules/notes/test-support/requests.ts";
import { openApp } from "#test-support/appScreen.tsx";
import { startHost } from "#test-support/host.ts";
import { postgres } from "#test-support/postgres.ts";
import { uiScreenVerbs } from "#test-support/uiScreenVerbs.ts";

export const noteStatistics = storyKit({
	...postgres,
	clock: Effect.runSync(DateTime.now),
	*create() {
		return { host: yield* startHost() };
	},
	inspect: ({ host }) => ({ baseUrl: host.baseUrl }),
	name: "note statistics",
	stages: ["notes"],
	verbs: ({ host }, story) => ({
		opensAs: Effect.fn("NoteStatistics.opensAs")(function* (role: typeof AppAccess.Role.Type, route: string) {
			story.tell(`somebody with the ${role} role opens ${route}`);
			const visitor = yield* host.signedIn(role, { role });
			const page = yield* openApp({ host, route, visitor });
			const screen = uiScreenVerbs(page, story.tell);
			yield* screen.settle();
			return {
				...screen,
				asksServerForStatistics: Effect.fn("NoteStatistics.asksServerForStatistics")(function* () {
					const client = yield* makeClient({ statistics: Statistics }, { protocol: visitor.protocol }).client;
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
		const notes = yield* notesRequests(yield* host.signedIn(name));
		yield* notes(name, () => undefined).create(title);
	});
}
