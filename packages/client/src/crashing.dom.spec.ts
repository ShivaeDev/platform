import { expect } from "vitest";
import { db } from "#test/uses/db.ts";
import { NoteLocked } from "#test/uses/host/refusals.ts";
import { opens, uses } from "#test/uses/story.ts";

const UNEXPECTED = "Something went wrong. Try again.";

for (const where of ["view", "queries"] as const) {
	uses.it(`a part whose ${where} crashes says so in its place`, [], function* ({ ada, theApp }) {
		yield* theApp.crashesIn(where);
		yield* ada.goes("/fault/reads");
		expect(yield* ada.sees()).toContain(`${UNEXPECTED}\nThe end`);
	});
}

uses.it("a part that crashes with a new answer says so and leaves the page alone", [opens("/fault/reads")], function* ({ ada, theApp, theServer }) {
	yield* theApp.crashesIn("view");
	yield* theServer.changes(() => {
		db.notes = [{ id: "a", words: "New" }];
	});
	expect(yield* ada.sees()).toContain(`Fault\n${UNEXPECTED}\nThe end`);
});

uses.it("what starts by itself may crash, and what she reads stays", [opens("/fault/starts")], function* ({ ada, theApp, theServer }) {
	yield* theApp.crashesIn("starts");
	yield* theServer.changes(() => {
		db.notes = [{ id: "a", words: "New" }];
	});
	expect(yield* ada.finds("New", UNEXPECTED)).toStrictEqual(["New"]);
});

for (const [where, tells] of [
	["rejections", UNEXPECTED],
	["says", "one"],
	["onDone", "Wrote one"],
] as const) {
	uses.it(`a button stays when the ${where} of its command crash`, [opens("/fault/rows")], function* ({ ada, theApp, theServer }) {
		yield* theApp.crashesIn(where);
		if (where === "rejections") {
			yield* theServer.breaks("notes.write", new NoteLocked({ by: "Bob" }));
		}
		yield* ada.presses("a one");
		expect(yield* ada.sees()).toContain(tells);
		yield* theApp.isRepaired();
		yield* theServer.works("notes.write");
		yield* ada.presses("a one");
		expect(db.notes[0]?.words).toBe("one");
	});
}

uses.it("a refresh that is refused in words that crash is told all the same", [opens("/fault/reads")], function* ({ ada, theApp, theServer }) {
	yield* theApp.crashesIn("rejections");
	yield* theServer.breaks("notes.get", new NoteLocked({ by: "Bob" }));
	yield* theServer.changes(() => undefined);
	expect(yield* ada.finds("It says Alpha", `${UNEXPECTED}\nDismiss`)).toStrictEqual(["It says Alpha", `${UNEXPECTED}\nDismiss`]);
});
