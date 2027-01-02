import { expect } from "vitest";
import { AFTER_EMPTY, SQUATS, setsEntry } from "#test/apps/setsEntry.ts";
import { forms } from "#test/page/formStory.ts";

const ROW_OF_THE_BACK = { ...SQUATS, sets: [{ exercise: "Row", id: "a", muscle: "back" }] };

const putBack = setsEntry(SQUATS, true);
forms.it("a pick that waits still waits when its row was removed and put back", [putBack.page], function* ({ got, picks, presses, settle, text }) {
	putBack.live.answers("legs", "Squat");
	yield* settle();
	yield* picks("Back");
	yield* presses("Remove set 1");
	yield* presses("Put back set 1");
	putBack.live.answers("back", "Row");
	yield* settle();
	expect(text()).toContain("Pick again");
	yield* picks("Row");
	expect(got()).toStrictEqual([{ ...SQUATS, sets: [] }, ROW_OF_THE_BACK]);
});

const recounted = setsEntry(AFTER_EMPTY);
forms.it(
	"after a removed row, a save and a reload, another muscle still waits for its exercises",
	[recounted.page],
	function* ({ got, inRow, presses, reloads, said, settle, text }) {
		recounted.live.answers("legs", "Squat");
		yield* settle();
		yield* presses("Remove set 1");
		yield* presses("Save");
		yield* inRow("Set 1").picks("Back");
		yield* reloads();
		yield* presses("Save");
		expect(said()).toContain("not there yet");
		recounted.live.answers("back", "Row");
		yield* settle();
		yield* presses("Save");
		expect(text()).toContain("Pick again");
		expect(got()).toStrictEqual([SQUATS]);
	},
);

const archived = setsEntry(AFTER_EMPTY);
forms.it(
	"an exercise that is archived by now stays in a row that nobody touched, also after a removed row, a save and a reload",
	[archived.page],
	function* ({ got, presses, reloads, settle }) {
		archived.live.answers("legs", "Lunge");
		yield* settle();
		yield* presses("Remove set 1");
		yield* presses("Save");
		yield* presses("Add set");
		yield* reloads();
		yield* presses("Save");
		expect(got()).toMatchObject([SQUATS, { sets: [...SQUATS.sets, { exercise: null }] }]);
	},
);
