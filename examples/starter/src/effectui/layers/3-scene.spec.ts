import { it } from "@effect/vitest";
import { Effect } from "effect";
import { HtmlLocator, HtmlScene } from "effect/ui/html/testing";
import { Locator } from "effect/ui/testing";
import { CreateMessage } from "#effectui/NotesPage.ts";
import { add, CreateNote, NoteCreate, title } from "./parts.ts";
import { messageOf, shown } from "./shown.ts";

it.effect("adds a note and empties the field", () =>
	Effect.gen(function* () {
		const scene = yield* HtmlScene.make(NoteCreate, {});
		scene
			.type(title, "Buy milk")
			.click(add)
			.expectExact(CreateNote.make({ title: "Buy milk" }))
			.expect(HtmlLocator.role("button", { name: "Adding…" }))
			.toBeDisabled()
			.resolve(CreateNote, CreateMessage.SucceededCreateNote({ title: "Buy milk" }))
			.expect(title)
			.toHaveValue("")
			.expect(Locator.text("Added Buy milk"))
			.toExist();
	}),
);

it.effect("asks for a title", () =>
	Effect.gen(function* () {
		const scene = yield* HtmlScene.make(NoteCreate, {});
		scene.click(add).expectNone().expect(HtmlLocator.role("alert")).toHaveText("Enter a title");
	}),
);

it("says what it saw", () => {
	const scene = () => HtmlScene.start(NoteCreate, {});
	shown(
		"scene-missing",
		messageOf(() => scene().click(HtmlLocator.role("button", { name: "Save" }))),
	);
	shown(
		"scene-text",
		messageOf(() => scene().click(add).expect(HtmlLocator.role("alert")).toHaveText("Title is required")),
	);
	shown(
		"scene-disabled",
		messageOf(() =>
			scene()
				.type(title, "a")
				.click(add)
				.keepPending(CreateNote)
				.click(HtmlLocator.role("button", { name: "Adding…" })),
		),
	);
});
