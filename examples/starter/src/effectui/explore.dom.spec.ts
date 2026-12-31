import { expect, it } from "vitest";
import { Story } from "effect/ui/testing";
import { makeClient } from "@shivaedev/contract/makeClient.ts";
import { CreateMessage, noteCreate } from "#effectui/NotesPage.ts";
import { Notes } from "#generated/modules/notes/Notes.ts";

const { CreateNote, NoteCreate } = noteCreate(makeClient({ notes: Notes }).api.notes);
const moves = {
	commands: [
		[
			CreateNote,
			{
				success: ({ title }: { readonly title: string }) => [
					CreateMessage.SucceededCreateNote({ title }),
					CreateMessage.FailedCreateNote({ message: "offline" }),
				],
			},
		],
	],
	messages: [CreateMessage.ChangedTitle({ value: "Buy milk" }), CreateMessage.ChangedTitle({ value: "Buy oat milk" }), CreateMessage.SubmittedForm()],
} as const;

it("one press is one note, whatever order things arrive in", () => {
	const result = Story.explore(NoteCreate, {}, { ...moves, depth: 12, invariant: (story) => story.pending.length <= 1 });
	console.log(result);
	expect(result.closed).toBe(true);
});
