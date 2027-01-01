import { expect } from "vitest";
import type { Days } from "@shivaedev/identity/day.ts";
import { days, Loan, plainly, TODAY } from "#test/apps/days.ts";
import { forms, holdsSaves, offline, shows } from "#test/page/formStory.ts";
import { form } from "#ui/form.ts";

const TUE = "Tuesday, January 12, 2027";
const THU = "Thursday, January 14, 2027";
const booked = days("12", "14");

// The list of bookings reaches the page by itself, before the answer to the save that changed it.
const reserves = shows((server) => {
	const Reserve = form(server.saves(Loan), (loan, { save }, { taken }: { readonly taken: readonly Days[] }) => [
		loan.days("When", { taken, today: TODAY }),
		save("Reserve"),
	]);
	return (h, turn) => Reserve(h, { taken: turn === 0 ? [] : [booked], toolId: 1 });
});

forms.it(
	"the days that she is saving are not called taken when her booking shows before the answer",
	[holdsSaves, reserves],
	function* ({ presses, said, turns }) {
		yield* presses(TUE);
		yield* presses(THU);
		yield* presses("Reserve");
		yield* turns();
		expect(plainly(said())).toBe("Jan 12 – 14, 2027");
	},
);

forms.it(
	"a booking whose answer got lost is hers, so she is not sent to other days and presses again",
	[offline, reserves],
	function* ({ comesBack, got, presses, said, turns }) {
		yield* presses(TUE);
		yield* presses(THU);
		yield* presses("Reserve");
		yield* turns();
		expect(plainly(said())).toBe("Jan 12 – 14, 2027");
		yield* comesBack();
		yield* presses("Reserve");
		expect(got()).toStrictEqual([booked, booked].map((each) => ({ days: each, toolId: 1 })));
	},
);

const own = days("12", "13");
const changes = shows((server) => {
	const Change = form(server.saves(Loan), (loan, { save }) => [loan.days("When", { taken: [own], today: TODAY }), save("Save")]);
	return (h) => Change(h, { days: own, toolId: 1 });
});

forms.it("after she has made her booking longer, its old days are not somebody else's", [changes], function* ({ presses, said }) {
	yield* presses(TUE);
	yield* presses(THU);
	yield* presses("Save");
	expect(plainly(said())).toBe("Jan 12 – 14, 2027");
});

const late = shows((server) => {
	const taken = [days("04", "11")];
	const Change = form(server.saves(Loan), (loan, { save }) => [loan.days("When", { taken, today: TODAY }), save("Save")]);
	return (h) => Change(h, { days: days("04", "08"), toolId: 1 });
});

forms.it("she keeps a tool longer that should be back already, which the page calls taken until today", [late], function* ({ got, presses }) {
	yield* presses("Friday, January 15, 2027");
	yield* presses("Save");
	expect(got()).toStrictEqual([{ days: days("04", "15"), toolId: 1 }]);
});
