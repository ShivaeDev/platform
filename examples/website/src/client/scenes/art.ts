import type { Html } from "effect/ui/html";

// Shows one drawing of public/art.svg, which holds the artwork of all scenes. `name` is the id of its <symbol> there.
export function art<M>(h: Html.H<M>, name: string) {
	return h.use.attr("href", `/art.svg#${name}`);
}
