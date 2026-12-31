import type { Html } from "effect/ui/html";

export function joinButton<M>(h: Html.H<M>, joining: boolean, pressed: M) {
	return h.button
		.class("join")
		.attr("type", "button")
		.disabled(joining)
		.on("click", pressed)
		.children(joining ? "One moment…" : "Give me chalk");
}
