import { Effect } from "effect";
import { answered } from "@shivaedev/test-story/server/answers.ts";
import type { signedIn } from "#readPolicy.ts";
import { board } from "#test/notes/Board.ts";
import { startWithoutPolicies } from "#test/notes/host.ts";
import { sentence } from "#test/notes/page.ts";
import type { NotesApp, Person } from "#test/notes/story.ts";

export function serverVerbs(app: NotesApp, tell: (line: string) => void) {
	return {
		// The host is already up, so its check at the start has passed.
		changesPolicyOfBoard: (policy: typeof signedIn | undefined) => {
			tell(`the running app ${policy === undefined ? "loses" : "changes"} the read policy of the notice board`);
			return Effect.acquireRelease(
				Effect.sync(() => {
					const declared = board.readPolicy;
					Reflect.set(board, "readPolicy", policy);
					return declared;
				}),
				(declared) => Effect.sync(() => Reflect.set(board, "readPolicy", declared)),
			);
		},
		letsRead: (reader: Person, owner: Person) => {
			tell(`the team's roster lets ${reader} read ${owner}'s notes again`);
			return Effect.sync(() => app.directory.guests.set(owner, new Set([reader])));
		},
		rosterAsked: () => Effect.sync(() => [...app.directory.asked]),
		rosterGoesDown: () => {
			tell("the team's roster goes down");
			return Effect.sync(() => {
				app.directory.up = false;
			});
		},
		rosterIsBack: () => {
			tell("the team's roster is back");
			return Effect.sync(() => {
				app.directory.up = true;
			});
		},
		startsWithoutPolicies: () => {
			tell("an app whose queries forgot their read policies starts");
			return answered(Effect.as(startWithoutPolicies, "started"), sentence);
		},
		takesAccessFrom: (reader: Person, owner: Person) => {
			tell(`the team's roster no longer lets ${reader} read ${owner}'s notes`);
			return Effect.sync(() => app.directory.guests.get(owner)?.delete(reader));
		},
		// Whose notes a handler read, for anybody.
		wasRead: () => Effect.sync(() => [...app.readNotes]),
	};
}
