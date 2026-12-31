import type { Html } from "effect/ui/html";
import { creature } from "#client/creature.ts";
import { followsPointer } from "#client/followsPointer.ts";

interface Companion {
	readonly isDry: boolean;
	readonly tool: "chalk" | "wiper";
	readonly who: Parameters<typeof creature>[1];
}

// This window's own creature. It is the mouse pointer on the wall, and what it holds is the chalk or the wiper, as wide as it wipes.
export function companion<M>(h: Html.H<M>, { isDry, tool, who }: Companion) {
	const wiper = h.svg
		.class("wiping")
		.attrs({ height: "28", viewBox: "0 0 48 28", width: "48" })
		.children(
			h.rect.attrs({ fill: "#a27e54", height: "15", rx: "4", width: "48" }),
			h.rect.attrs({ fill: "#e4e1d6", height: "13", rx: "3", width: "48", y: "14" }),
		);
	return h.div
		.key("companion")
		.class("companion", tool)
		.attrs({ "aria-hidden": "true", "data-at": "away" })
		.onMount(followsPointer())
		.children(
			creature(h, who, tool === "chalk" && !isDry ? "chalk" : "nothing"),
			tool === "wiper" && !isDry && wiper,
			isDry && h.small("Out of tokens for a moment"),
		);
}
