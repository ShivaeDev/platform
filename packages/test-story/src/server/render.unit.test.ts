import { expect, it } from "vitest";
import { toJson } from "#server/render.ts";

it("prints native values in words and marks a value that it has already shown", () => {
	const counters = { loaves: 0 };

	const json = toJson({
		counters,
		duplicate: counters,
		identifier: 9007199254740993n,
		ingredients: new Map([[{ grain: "rye" }, 2]]),
		marker: Symbol("waiting"),
		orders: new Set(["rye", "oat"]),
		problem: new RangeError("capacity exceeded"),
	});

	expect(JSON.parse(json)).toStrictEqual({
		counters: { loaves: 0 },
		duplicate: "[shown above]",
		identifier: "9007199254740993n",
		ingredients: { '{"grain":"rye"}': 2 },
		marker: "Symbol(waiting)",
		orders: ["rye", "oat"],
		problem: "RangeError: capacity exceeded",
	});
});
