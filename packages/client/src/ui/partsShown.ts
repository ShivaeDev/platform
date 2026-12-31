import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";

// Several parts are a list, and what stands around the view sets the space between them.
export type Shown<M> = View.Children<M, never> | View.Content<M> | false | string;

function isList<M>(shown: Shown<M>): shown is View.Children<M, never> {
	return Array.isArray(shown);
}

// Elements without a key are told apart by their position, so a part that is not there leaves a mark. Without it a list that appears above
// a form would start that form again.
export function partsShown<M>(h: Html.H<M>, shown: Shown<M>) {
	return (isList(shown) ? shown : [shown]).map((part) => (part === false || part === null || part === undefined ? h.span.attr("hidden", "") : part));
}
