import { Effect, Option } from "effect";
import { makeClient } from "@shivaedev/contract/makeClient.ts";
import { httpVisitor } from "@shivaedev/test-story/server/httpVisitor.ts";
import { Notes } from "#test/notes/Notes.ts";
import type { Host } from "#test/notes/openHost.ts";
import type { Person } from "#test/notes/people.ts";
import type { Note } from "#test/notes/Store.ts";

// A second device of the same person. What its screen shows is another story's concern, so it speaks to the server directly.
export const openPhone = Effect.fnUntraced(function* (host: Host, person: Person) {
	const visitor = yield* httpVisitor(host.phoneUrl);
	yield* visitor.seedCookies([host.people.signsIn(person)]);
	const notes = yield* makeClient({ notes: Notes }, { protocol: visitor.protocol }).client;
	return {
		adds: (title: string) => notes["notes.add"]({ items: [], notebook: "Home", title }),
		deletes: (id: number) => notes["notes.remove"]({ id }),
		pins: (id: number) => notes["notes.pin"]({ id }),
		saves: Effect.fnUntraced(function* (id: number, change: Partial<Pick<Note, "text" | "title">>) {
			const note = Option.getOrThrow(yield* host.store.read(id, person));
			return yield* notes["notes.save"]({ id, text: note.text, title: note.title, version: note.version, ...change });
		}),
	};
});
