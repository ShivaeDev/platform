import { Effect } from "effect";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { BY_ID } from "#test/Generated.ts";
import { attempt } from "#test/outcome.ts";
import { profiles, turnIsList } from "#test/profiles.ts";
import { amountIsText, inNewYork, payment, queries } from "#test/queries.ts";

queries.it("exact numbers, dates and lists come back as they were written", [], function* ({ payments, samples }) {
	const lists = [
		{ id: 1, values: [-2_147_483_648, 0, 2_147_483_647] },
		{ id: 2, values: [] },
	];
	yield* payments.insertVoid(payment);
	yield* samples.insertMany(lists);

	yield* outcomes([
		["payment", () => payments.findById(1), payment],
		["samples", () => samples.findMany({ orderBy: BY_ID }), lists],
	]);
});

queries.it("a time without a zone is stored and read as UTC while the server runs in New York", [inNewYork], function* ({ payments, sql }) {
	yield* payments.insertVoid(payment);

	yield* outcomes([
		["stored text", () => sql`select local_time::text from payments`, [{ "local_time": "2026-09-19 10:11:12.345" }]],
		["read back", () => payments.findById(1), { "local_time": payment.local_time }],
	]);
});

profiles.it(
	"a json column keeps a message's keys in the order written, a jsonb column keeps its value, null is stored as SQL NULL, and a client gets all three as plain JSON",
	[],
	function* ({ answersWith, sql, turns }) {
		const message = Object.fromEntries([
			["type", "tool_use"],
			["id", "toolu_1"],
			[
				"input",
				Object.fromEntries([
					["query", "notes"],
					["limit", 5],
				]),
			],
		]);
		yield* turns.insertVoid({ id: 1, indexed: message, message, reply: null });

		yield* outcomes([
			[
				"stored",
				() => sql`select message::text as json, indexed::text as jsonb, reply::text from turns`,
				[
					{
						json: '{"type":"tool_use","id":"toolu_1","input":{"query":"notes","limit":5}}',
						jsonb: '{"id": "toolu_1", "type": "tool_use", "input": {"limit": 5, "query": "notes"}}',
						reply: null,
					},
				],
			],
			["read back", () => turns.findById(1), { indexed: message, message, reply: null }],
			["sent to a client", () => Effect.flatMap(turns.findById(1), answersWith), { id: 1, indexed: message, message, reply: null }],
		]);
	},
);

queries.it(
	"a stored number that is no number fails every read instead of reaching the screen",
	[amountIsText],
	function* ({ lines: { aggregate, findMany, findOne, latestPerGroup } }) {
		const newest = { limit: 1, orderBy: [{ direction: "desc", field: "id" }], partitionBy: ["name"] } as const;

		yield* outcomes([
			["findMany", () => attempt(findMany({})), "failed with schema error at 0.amount"],
			["findOne", () => attempt(findOne({})), "failed with schema error at 0.amount"],
			["latestPerGroup", () => attempt(latestPerGroup(newest)), "failed with schema error at 0.amount"],
			[
				"aggregate",
				() => attempt(aggregate({ aggregates: { highest: { max: "amount" } }, groupBy: ["name"] })),
				"failed with schema error at 0.highest",
			],
		]);
	},
);

profiles.it("a stored JSON value of the wrong shape fails the read", [turnIsList], function* ({ turns: { findMany } }) {
	yield* outcomes([
		["json column", () => attempt(findMany({ select: ["message"] })), "failed with schema error at 0.message"],
		["jsonb column", () => attempt(findMany({ select: ["indexed"] })), "failed with schema error at 0.indexed"],
	]);
});
