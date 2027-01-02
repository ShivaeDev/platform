import { Effect, Schema } from "effect";
import { Cents, roundCents, sumCents } from "@shivaedev/money/cents.ts";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { readSql } from "#readSql.ts";
import { amounts } from "#test/amounts.ts";
import { attempt } from "#test/outcome.ts";

const Total = Schema.Struct({ total: Cents });
const house = Cents.make(3_000_000_007);
const worked = [
	{ hours: 2.5, rate: Cents.make(6757) },
	{ hours: 0.25, rate: Cents.make(1998) },
];
const lines = worked.map((each, id) => ({ ...each, amount: house, id }));

amounts.it("the database adds amounts up to the cent, also above 21 million, and as an invoice rounds them", [], function* ({ insertVoid, sql }) {
	yield* Effect.forEach(lines, insertVoid);
	yield* outcomes([
		["the sum", () => readSql(Total)`select sum(amount) as total from lines`, [{ total: 2 * house }]],
		["the sum of no rows", () => readSql(Total)`select coalesce(sum(amount), 0) as total from lines where id > 9`, [{ total: 0 }]],
		["an average", () => readSql(Total)`select round(avg(amount)) as total from lines`, [{ total: house }]],
		[
			"hours times a rate",
			() => readSql(Total)`select sum(round((hours * rate)::numeric))::float8 as total from lines`,
			[{ total: sumCents(worked.map(({ hours, rate }) => roundCents(hours * rate))) }],
		],
		["part of a cent", () => attempt(sql`update lines set amount = 12.5`), "failed with constraint error (SQLSTATE 23514)"],
		["no number", () => attempt(sql`update lines set amount = 'NaN'`), "failed with unknown error (SQLSTATE 22003)"],
	]);
});
