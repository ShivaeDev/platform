import { Effect } from "effect";
import { makeClient } from "@shivaedev/contract/makeClient.ts";
import type { httpVisitor } from "@shivaedev/test-story/server/httpVisitor.ts";
import { Notes } from "#generated/modules/notes/Notes.ts";
import type { Note } from "#modules/notes/model.ts";

export const notesRequests = Effect.fn("NotesStory.notesRequests")(function* ({
	protocol,
}: Pick<Effect.Success<ReturnType<typeof httpVisitor>>, "protocol">) {
	const client = yield* makeClient({ notes: Notes }, { protocol }).client;
	return (name: string, tell: (line: string) => void) => {
		function told<A, E, R>(line: string, request: Effect.Effect<A, E, R>) {
			return Effect.andThen(
				Effect.sync(() => tell(`${name} ${line}`)),
				request,
			);
		}
		return {
			create: (title: string) => told(`adds the note ${JSON.stringify(title)}`, client["notes.create"]({ title })),
			delete: ({ id, title, version }: typeof Note.Type) => told(`deletes ${JSON.stringify(title)}`, client["notes.delete"]({ id, version })),
			edit: ({ id, title, version }: typeof Note.Type, next: string) =>
				told(`renames ${JSON.stringify(title)} to ${JSON.stringify(next)}`, client["notes.update"]({ id, title: next, version })),
			import: (sourceId: number) => told(`imports source note ${sourceId}`, client["notes.import"]({ id: sourceId })),
			list: () => told("lists the notes", client["notes.list"]()),
			open: ({ id, title }: typeof Note.Type) => told(`opens ${JSON.stringify(title)}`, client["notes.get"]({ id })),
		};
	};
});
