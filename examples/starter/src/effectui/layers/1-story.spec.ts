import { expect, it } from "@effect/vitest";
import { Effect } from "effect";
import { ToastProvider } from "effect/ui/kit";
import { Story } from "effect/ui/testing";
import { EditMessage } from "#effectui/NotePage.ts";
import { refused } from "#effectui/platform.ts";
import { NoteEditor, SaveNote } from "./parts.ts";
import { messageOf, shown } from "./shown.ts";

const note = { id: 1, title: "Buy milk", version: 1, wordCount: 2 };
const theirs = { ...note, title: "Buy oat milk", version: 2 };

it.effect("keeps what I typed when somebody else saves first", () =>
	Effect.gen(function* () {
		const story = yield* Story.make(NoteEditor, { note, refreshing: false });
		story.send(EditMessage.ChangedTitle({ value: "Buy bread" }));
		story.props({ note: theirs, refreshing: false });
		expect(story.model.form.values.title).toBe("Buy bread");
		story.send(EditMessage.SubmittedForm()).expectExact(SaveNote.make({ id: 1, title: "Buy bread", version: 2 }));
		story.resolve(SaveNote, EditMessage.Saved({ note: { ...theirs, title: "Buy bread", version: 3 } }));
	}),
);

it.effect("shows a refusal as a notice", () =>
	Effect.gen(function* () {
		const story = yield* Story.make(NoteEditor, { note, refreshing: false });
		story.send(EditMessage.ChangedTitle({ value: "Buy bread" })).send(EditMessage.SubmittedForm());
		story.resolve(SaveNote, EditMessage.Failed({ message: "Somebody changed this note" }));
		story.sent(ToastProvider, refused("Somebody changed this note"));
	}),
);

it("says what was left open", () => {
	const story = Story.start(NoteEditor, { note, refreshing: false })
		.send(EditMessage.ChangedTitle({ value: "Buy bread" }))
		.send(EditMessage.SubmittedForm());
	shown(
		"story-unanswered",
		messageOf(() => story.send(EditMessage.ClickedDelete())),
	);
	shown(
		"story-wrong-args",
		messageOf(() => story.expectExact(SaveNote.make({ id: 1, title: "Buy bread", version: 7 }))),
	);
	shown(
		"story-end",
		messageOf(() =>
			Effect.runSync(
				Effect.scoped(
					Effect.map(Story.make(NoteEditor, { note, refreshing: false }), (open) =>
						open.send(EditMessage.ChangedTitle({ value: "x" })).send(EditMessage.SubmittedForm()),
					),
				),
			),
		),
	);
});
