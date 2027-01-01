import type { Html } from "effect/ui/html";
import { creature, type NamedCreature } from "#client/creature/creature.ts";
import { TOOL_TIPS } from "#client/creature/ToolShapes.ts";
import { followPointer } from "#client/followPointer.ts";
import { type Tool, type ToolInHand, toolWidth } from "#client/tools/toolbox.ts";

type ToolAndStrength = Pick<ToolInHand, "strength"> & { readonly tool: Tool };

interface OwnCreature {
	readonly hand: ToolAndStrength;
	readonly isOutOfTokens: boolean;
	readonly look: NamedCreature;
}

const CREATURE_HEIGHT_PX = 52;
const PICTURE_HEIGHT = 72;
const BELOW_ITS_FEET = [13, 72] as const;

function picturePx(distance: number) {
	return `${(distance * CREATURE_HEIGHT_PX) / PICTURE_HEIGHT}px`;
}

function wiperPicture<M>(h: Html.H<M>) {
	return h.svg
		.class("wiper-picture")
		.attrs({ height: "28", viewBox: "0 0 48 28", width: "48" })
		.children(
			h.rect.attrs({ fill: "#a27e54", height: "15", rx: "4", width: "48" }),
			h.rect.attrs({ fill: "#e4e1d6", height: "13", rx: "3", width: "48", y: "14" }),
		);
}

// A circle as wide as what the tool covers. Chalk and pencil are so thin that it would only hide them, and the wiper's picture has its real size.
function toolWidthRing<M>(h: Html.H<M>, { strength, tool }: ToolAndStrength) {
	const hasRing = tool !== "wiper" && tool !== "chalk" && tool !== "pencil";
	return hasRing && h.i.class("tool-width-ring").style({ "--fraction-of-sheet": `${toolWidth(tool, strength) / 1000}` });
}

// The visitor's own creature, which takes the place of the mouse pointer on the chalkboard. The tip of the tool that it holds is where the mouse
// points. Each save costs a part of a token, and without tokens the creature puts the tool away and says so.
export function ownCreature<M>(h: Html.H<M>, { hand, isOutOfTokens, look }: OwnCreature) {
	const { tool } = hand;
	const isWiper = tool === "wiper";
	const [tipX, tipY] = isWiper ? BELOW_ITS_FEET : TOOL_TIPS[tool];
	return h.div
		.key("own-creature")
		.class("own-creature")
		.attrs({ "aria-hidden": "true", "data-pointer-over": "nothing" })
		.style({ "--creature-height": `${CREATURE_HEIGHT_PX}px`, "--creature-left": picturePx(-tipX), "--creature-top": picturePx(-tipY) })
		.onMount(followPointer())
		.children(
			!isOutOfTokens && toolWidthRing(h, hand),
			creature(h, look, { holding: isWiper || isOutOfTokens ? "nothing" : tool, pose: "still" }),
			isWiper && !isOutOfTokens && wiperPicture(h),
			isOutOfTokens && h.small.class("out-of-tokens-notice").children("Out of tokens for a moment"),
		);
}
