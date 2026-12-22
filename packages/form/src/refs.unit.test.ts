import { expect, it } from "@effect/vitest";
import * as AtomRef from "effect/reactivity/AtomRef";
import { propertyRef } from "#refs.ts";

it("a ref to a member reads, replaces and updates it inside its parent, and sees it go", () => {
	const order = AtomRef.make<{ readonly parts: readonly { readonly count: number; readonly name: string }[] }>({
		parts: [
			{ count: 1, name: "Bell" },
			{ count: 2, name: "Tyre" },
		],
	});
	const count = propertyRef(order, "parts").prop(1).prop("count");
	expect(count.value).toBe(2);

	order.set({
		parts: [
			{ count: 1, name: "Bell" },
			{ count: 5, name: "Tyre" },
		],
	});
	count.update((current) => current + 1);

	expect(order.value).toStrictEqual({
		parts: [
			{ count: 1, name: "Bell" },
			{ count: 6, name: "Tyre" },
		],
	});

	order.set({ parts: [{ count: 1, name: "Bell" }] });

	expect(count.value).toBeUndefined();
});
