import type { Html } from "effect/ui/html";

// One drawing out of public/art.svg.
export function art<M>(h: Html.H<M>, name: string) {
	return h.use.attr("href", `/art.svg#${name}`);
}
