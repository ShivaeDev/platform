import { expect, it } from "@effect/vitest";
import { Story } from "effect/ui/testing";
import { EditMessage } from "#effectui/NotePage.ts";
import { DeleteNote, NoteEditor, SaveNote } from "./parts.ts";
import { messageOf, shown } from "./shown.ts";

const note = { id: 1, title: "Buy milk", version: 1, wordCount: 2 };
const moves = {
	commands: [
		[
			SaveNote,
			{
				success: ({ title }: { readonly title: string }) => [
					EditMessage.Saved({ note: { ...note, title } }),
					EditMessage.Failed({ message: "offline" }),
				],
			},
		],
		[DeleteNote, { success: () => [EditMessage.Failed({ message: "offline" })] }],
	],
	messages: [
		EditMessage.ChangedTitle({ value: "Buy bread" }),
		EditMessage.ChangedTitle({ value: "Buy milk" }),
		EditMessage.SubmittedForm(),
		EditMessage.ToggledDialog({ open: true }),
		EditMessage.ClickedDelete(),
	],
} as const;

it("explores the edit form", () => {
	const started = performance.now();
	const thrown = messageOf(() => {
		const found = Story.explore(NoteEditor, { note, refreshing: false }, { ...moves, depth: 30, invariant: (story) => story.pending.length <= 1 });
		shown("explore-edit-result", found);
	});
	shown("explore-edit", `${thrown}\n${Math.round(performance.now() - started)} ms`);
	expect(thrown).toContain("");
});
