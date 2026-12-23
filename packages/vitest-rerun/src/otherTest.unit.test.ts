import { expect, it } from "vitest";
import { otherTest } from "#otherTest.ts";

const pay = { id: "1_0_0", name: "pays", type: "test" };
const refund = { id: "1_0_1", name: "refunds", type: "test" };
const cart = { id: "1_0", name: "cart", tasks: [pay, refund], type: "suite" };

it.each([
	{ change: "nothing", other: undefined, rerun: [cart] },
	{ change: "a new test", other: "ships", rerun: [cart, { id: "1_1", name: "ships", type: "test" }] },
	{ change: "a test that is gone", other: "refunds", rerun: [{ ...cart, tasks: [pay] }] },
	{
		change: "two tests that changed places",
		other: "refunds",
		rerun: [
			{
				...cart,
				tasks: [
					{ ...pay, name: "refunds" },
					{ ...refund, name: "pays" },
				],
			},
		],
	},
])("$change after a rerun names $other", ({ other, rerun }) => {
	expect(otherTest([cart], rerun)).toBe(other);
});
