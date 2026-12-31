import type { Html } from "effect/ui/html";
import { creature, type Who } from "#client/creature/creature.ts";
import { TIPS } from "#client/creature/heldOf.ts";
import { followsPointer } from "#client/followsPointer.ts";
import { type Held, type Tool, widthOf } from "#client/tools/toolbox.ts";

interface Companion {
	readonly hand: Pick<Held, "strength"> & { readonly tool: Tool };
	readonly isDry: boolean;
	readonly who: Who;
}

const HEIGHT = 52;

// How much of the sheet a wide tool reaches. The chalk and the pencil are thin enough to see it on their own.
function ring<M>(h: Html.H<M>, { strength, tool }: Companion["hand"]) {
	return tool !== "wiper" && tool !== "chalk" && tool !== "pencil" && h.i.class("ring").style({ "--wide": `${widthOf(tool, strength) / 1000}` });
}

// This window's own creature. It is the mouse pointer on the wall, and what it holds is the tool, as wide as it works.
export function companion<M>(h: Html.H<M>, { hand, isDry, who }: Companion) {
	const { tool } = hand;
	const [x, y] = tool === "wiper" ? [13, 72] : TIPS[tool];
	const wiper = h.svg
		.class("wiping")
		.attrs({ height: "28", viewBox: "0 0 48 28", width: "48" })
		.children(
			h.rect.attrs({ fill: "#a27e54", height: "15", rx: "4", width: "48" }),
			h.rect.attrs({ fill: "#e4e1d6", height: "13", rx: "3", width: "48", y: "14" }),
		);
	return h.div
		.key("companion")
		.class("companion")
		.attrs({ "aria-hidden": "true", "data-at": "away" })
		.style({ "--high": `${HEIGHT}px`, "--tip-x": `${(-x * HEIGHT) / 72}px`, "--tip-y": `${(-y * HEIGHT) / 72}px` })
		.onMount(followsPointer())
		.children(
			!isDry && ring(h, hand),
			creature(h, who, { holding: tool === "wiper" || isDry ? "nothing" : tool, how: "still" }),
			tool === "wiper" && !isDry && wiper,
			isDry && h.small("Out of tokens for a moment"),
		);
}
