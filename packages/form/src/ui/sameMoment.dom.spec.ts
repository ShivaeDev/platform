import { Schema } from "effect";
import { expect } from "vitest";
import { colourPicker } from "#test/apps/colourPicker.ts";
import { liveRecord, TAG } from "#test/apps/liveRecord.ts";
import { Id } from "#test/apps/studio.ts";
import { forms, shows } from "#test/page/formStory.ts";
import { form } from "#ui/form.ts";

const waits = liveRecord(true);
forms.it("what waited for its choices is saved when a newer record comes in the same moment", [waits.page], function* ({ got, picks, settle, text }) {
	waits.live.answers("any", "Hall");
	yield* settle();
	yield* picks("Back");
	expect(text()).toContain("Not saved yet");
	waits.live.answers("title", "Theirs");
	waits.live.answers("back", "Hall", "Attic");
	yield* settle();
	expect(got()).toStrictEqual([{ ...TAG, muscle: "back", title: "Theirs" }]);
});

const picked = liveRecord(false);
forms.it(
	"a newer record that comes in the moment of a pick is not overwritten by what she saved before",
	[picked.page],
	function* ({ comesWith, got, presses, settle, types, value }) {
		picked.live.answers("any", "Hall");
		yield* settle();
		yield* types("Title (optional)", "Mine");
		yield* presses("Save");
		yield* comesWith("Blue", () => picked.live.answers("title", "Theirs"));
		expect(value({ label: "Title (optional)" })).toBe("Theirs");
		yield* presses("Save");
		expect(got()).toStrictEqual([
			{ ...TAG, title: "Mine" },
			{ ...TAG, colour: "blue", title: "Theirs" },
		]);
	},
);

const Sticker = Schema.Struct({ colour: Schema.NullOr(Schema.Literals(["red", "blue"])), id: Id, kind: Schema.Literals(["plain", "coloured"]) });
const sticker = shows((server) => {
	const Form = form(server.saves(Sticker), (one, { save }) => [
		one.kind(),
		one.kind.value === "coloured" && one.colour.draw("Colour", colourPicker),
		save(),
	]);
	return (h) => Form(h, { colour: null });
});
forms.it("what she picked in a control of the app is not sent once it is gone from the screen", [sticker], function* ({ got, picks, presses }) {
	yield* picks("Coloured");
	yield* presses("Blue");
	yield* picks("Plain");
	yield* presses("Save");
	expect(got()).toMatchObject([{ colour: null, kind: "plain" }]);
});
