import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { PRECISE_AMOUNT } from "#test/codecModels.ts";
import { codecs, inTimezone } from "#test/codecs.ts";
import { jsonColumns } from "#test/jsonColumns.ts";

const LARGEST_BIGINT = 9_223_372_036_854_775_807n;
const INTEGER_LIMITS = [-2_147_483_648, 0, 2_147_483_647];

codecs.it("exact numbers, dates and lists come back as they were written", [], function* ({ insertPayment, insertSamples, payment, samples }) {
	yield* insertPayment({ sequence: LARGEST_BIGINT });
	yield* insertSamples([
		{ id: 1, values: INTEGER_LIMITS },
		{ id: 2, values: [] },
	]);

	yield* outcomes([
		[
			"payment",
			() => payment(),
			{
				amount: PRECISE_AMOUNT,
				createdAt: "a database-generated date",
				dueOn: "2026-09-30",
				localTime: "2026-09-19T10:11:12.345Z",
				note: null,
				sequence: LARGEST_BIGINT,
				settledAt: "2026-09-19T10:11:12.345Z",
			},
		],
		[
			"samples",
			() => samples(),
			[
				{ id: 1, values: INTEGER_LIMITS },
				{ id: 2, values: [] },
			],
		],
	]);
});

codecs.it(
	"a time without a zone is stored and read as UTC while the server runs in New York",
	[inTimezone("America/New_York")],
	function* ({ insertPayment, payment, storedLocalTime }) {
		yield* insertPayment({ "local_time": new Date("2026-09-19T10:11:12.345Z") });

		yield* outcomes([
			["stored text", () => storedLocalTime(), "2026-09-19 10:11:12.345"],
			["read back", () => payment(), expect.objectContaining({ localTime: "2026-09-19T10:11:12.345Z" })],
		]);
	},
);

const TOOL_USE = '{"type":"tool_use","id":"toolu_1","input":{"query":"notes","limit":5}}';

jsonColumns.it(
	"a json column keeps a message's keys in the order written, a jsonb column keeps its value, and null is stored as SQL NULL",
	[],
	function* ({ jsonMessage, jsonbMessage, saveTurn, storedReply }) {
		yield* saveTurn(TOOL_USE);

		yield* outcomes([
			["json text", () => jsonMessage(), TOOL_USE],
			["jsonb text", () => jsonbMessage(), '{"id":"toolu_1","type":"tool_use","input":{"limit":5,"query":"notes"}}'],
			["reply that is null", () => storedReply(), "SQL NULL"],
		]);
	},
);
