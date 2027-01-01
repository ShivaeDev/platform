import { Effect, Schema } from "effect";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { keepDeleted } from "#keepDeleted.ts";
import { mapSqlError } from "#mapSqlError.ts";
import { Days, Loan, loans } from "#test/loans.ts";
import { attempt } from "#test/outcome.ts";
import { transact } from "#transact.ts";

const week = Days.make({ from: "2027-02-22", to: "2027-02-28" });
const turnOfTheYear = Days.make({ from: "2027-12-31", to: "2028-02-29" });

loans.it("a tool is lent from one day to another, and nobody else gets it on one of them", [], function* ({ loans: { insertVoid } }) {
	const onSqlError = mapSqlError({ constraints: { "loans_free": () => new Error("Somebody took one of those days") } });
	function lend(from: string, to: string, id: number) {
		return attempt(insertVoid({ days: Days.make({ from, to }), id, kept: null, tool: 1 }).pipe(transact({ onSqlError })));
	}
	yield* insertVoid({ days: week, id: 1, kept: null, tool: 1 });
	yield* outcomes([
		["its last day", () => lend("2027-02-28", "2027-03-01", 2), "failed with Somebody took one of those days"],
		["the day after", () => lend("2027-03-01", "2027-03-01", 3), undefined],
		["another mistake", () => lend("2027-04-01", "2027-04-01", 3), expect.stringContaining("SQLSTATE 23505")],
	]);
});

loans.it("days keep their last day on every way through a column", [], function* ({ loans: { findMany, insertVoid, update }, sql }) {
	yield* insertVoid({ days: week, id: 1, kept: turnOfTheYear, tool: 1 });
	const wire = Schema.toCodecJson(Schema.Struct(Loan.fields));
	const overlapping = Schema.encodeUnknownSync(Loan.fields.days)(Days.make({ from: "2027-02-28", to: "2027-03-05" }));
	yield* outcomes([
		["read", () => findMany({ where: { days: week } }), [{ days: week, id: 1, kept: turnOfTheYear }]],
		["taken back", () => update({ id: 1, kept: null }, { columns: ["kept"] }), { kept: null }],
		["sent", () => Effect.flatMap(findMany({}), ([loan]) => Schema.encodeUnknownEffect(wire)(loan)), { days: { ...week }, kept: null }],
		["that share a day", () => sql`select id from loans where days && ${overlapping}`, [{ id: 1 }]],
	]);
});

loans.it("a range without an end is no answer", [], function* ({ loans: { findMany }, sql }) {
	yield* sql`insert into loans select id, 1, range::daterange from (values (1, '[2027-01-01,)'), (2, 'empty')) as odd (id, range)`;
	yield* sql`insert into loans values (3, 2, '[2027-01-01,infinity)')`;
	yield* outcomes([
		["open at its end", () => attempt(findMany({ where: { id: 1 } })), "failed with schema error at 0.days.from"],
		["empty", () => attempt(findMany({ where: { id: 2 } })), "failed with schema error at 0.days.from"],
		["up to infinity", () => attempt(findMany({ where: { id: 3 } })), "failed with schema error at 0.days.to"],
	]);
});

const oneDay = Days.make({ from: "2027-01-10", to: "2027-01-10" });

loans.it(
	"only an agreed loan holds its days, a deleted one gives them back, and it does not return over somebody else's",
	[],
	function* ({ asked: { delete: remove, insertVoid, restore, update }, sql }) {
		const taken = "failed with constraint error (SQLSTATE 23P01)";
		function asks(id: number) {
			return insertVoid({ agreed: false, days: oneDay, id, tool: 1 });
		}
		function agrees(id: number) {
			return attempt(Effect.asVoid(update({ agreed: true, id }, { columns: ["agreed"] })));
		}
		yield* keepDeleted("asked");
		yield* keepDeleted("asked");

		yield* outcomes([
			["two ask", () => Effect.andThen(asks(1), asks(2)), undefined],
			["the first is agreed", () => agrees(1), undefined],
			["the second too", () => agrees(2), taken],
			["the first is deleted", () => remove({ id: 1 }), undefined],
			["the second again", () => agrees(2), undefined],
			["the first comes back", () => attempt(restore({ id: 1 })), taken],
			[
				"rules",
				() => sql`select conname from pg_constraint where contype = 'x' and conrelid = 'asked_with_deleted'::regclass`,
				[{ conname: "asked_free" }],
			],
		]);
	},
);
