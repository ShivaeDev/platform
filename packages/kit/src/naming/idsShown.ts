import { View } from "effect/ui";
import { teller } from "#holding/teller.ts";
import { idsInside } from "#naming/idsInside.ts";
import { idsOf } from "#naming/idsOf.ts";
import { type Contents, listOf } from "#opening/listOf.ts";

// Whose dialog it is, read off what stands in it. A form and a component of the page have their record in their props, and the kit's own
// controls tell their ids themselves.
export function idsShown<M>(draw: (close: M) => Contents<M>) {
	return () =>
		idsInside(() =>
			View.children(listOf(draw(teller(undefined)({ _tag: "Shut" }))))
				.flatMap((node) => [...View.nodes(node)])
				.filter((node) => node._tag === "Child")
				.map(({ props }) => idsOf(props)),
		);
}
