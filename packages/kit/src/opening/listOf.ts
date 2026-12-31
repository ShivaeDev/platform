import { View } from "effect/ui";

// One thing, or several in a list, which may hold lists.
export type Contents<M> = View.Input<M, unknown> | readonly View.Input<M, unknown>[];

export function listOf<M, const C extends Contents<M>>(contents: C): View.Children<M, View.Requirements<C>> {
	return View.children<M>([contents].flat());
}
