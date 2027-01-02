import { expect } from "vitest";
import { market, marketPage } from "#test/apps/market.ts";
import { forms } from "#test/page/formStory.ts";

forms.it("an amount whose shop has no name yet is told, not dropped", [marketPage()], function* ({ got, inRow, presses, said }) {
	yield* presses("Add shop");
	yield* inRow("Shop 2").types("Pieces", "5");
	yield* presses("Save");
	expect([got(), said()]).toStrictEqual([[], "Shop 2, Shop: Required."]);
	yield* inRow("Shop 2").types("Shop", "Barn");
	yield* presses("Save");
	expect(got()).toStrictEqual([{ ...market, stock: { Barn: 5, Mill: 4 } }]);
});

forms.it("a day that nobody filled in asks for nothing while another one changes", [marketPage()], function* ({ got, inRow, presses }) {
	yield* inRow("Monday").types("Opens at", "10");
	yield* presses("Save");
	expect(got()).toStrictEqual([{ ...market, days: { mon: { closes: 17, opens: 10 } } }]);
});

forms.it("a button fills the days that the page names", [marketPage()], function* ({ got, inRow, presses }) {
	yield* presses("Long days");
	expect([inRow("Monday").value("Opens at"), inRow("Tuesday").value("Opens at")]).toStrictEqual(["8", "8"]);
	yield* presses("Save");
	expect(got()).toStrictEqual([{ ...market, days: { mon: { closes: 20, opens: 8 }, tue: { closes: 20, opens: 8 } } }]);
});

forms.it("an empty text that the record held stays while she writes another one", [marketPage()], function* ({ got, presses, types }) {
	yield* types("English", "Hi");
	yield* presses("Save");
	expect(got()).toStrictEqual([{ ...market, words: { de: "", en: "Hi" } }]);
});

forms.it("a table that may be missing stays missing", [marketPage({ words: null })], function* ({ got, inRow, presses }) {
	yield* inRow("Monday").types("Opens at", "10");
	yield* presses("Save");
	expect(got()).toStrictEqual([{ ...market, days: { mon: { closes: 17, opens: 10 } }, words: null }]);
});

forms.it("each day of the weekend is there, and a box says whether it is open", [marketPage({ startAt: "week.sat.opens" })], function* (page) {
	yield* page.settle();
	expect(page.inHand()).toBe("Saturday, Opens at: 10");
	yield* page.picks("Sunday");
	yield* page.inRow("Sunday").types("Opens at", "11");
	yield* page.presses("Save");
	expect(page.said()).toBe("Weekend, Sunday, Closes at: Required.");
	yield* page.inRow("Sunday").types("Closes at", "12");
	yield* page.presses("Save");
	expect(page.got()).toStrictEqual([{ ...market, week: { ...market.week, sun: { closes: 12, opens: 11 } } }]);
});

forms.it("an answer that reads a whole guest waits until there is one, and tells it in the app's words", [marketPage()], function* (page) {
	yield* page.presses("Add guest");
	yield* page.inRow("Guest 2").types("Email", "ADA@x");
	yield* page.presses("Save");
	expect([page.got(), page.said()]).toStrictEqual([[], "Guest 2: She is invited already."]);
});

forms.it("once the only item is given away, coins may still be added", [marketPage()], function* ({ inRow, presses }) {
	yield* presses("Add prize");
	yield* inRow("Prize 2").picks("Coins");
	expect(inRow("Prize 2").takesNothing("Coins")).toBe(false);
});

forms.it("the page opens at a day that has no hours yet", [marketPage({ startAt: "days.tue.opens" })], function* ({ inHand, settle }) {
	yield* settle();
	expect(inHand()).toBe("Days, Tuesday");
});
