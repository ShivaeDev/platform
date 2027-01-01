import type { Html } from "effect/ui/html";
import { Button } from "@shivaedev/kit/Button.ts";
import { IconButton } from "@shivaedev/kit/IconButton.ts";
import { Popover } from "@shivaedev/kit/Popover.ts";
import { CHALK_COLOURS } from "#client/chalkColours.ts";
import { type RateLimit, tokenRing } from "#client/tokenBucket.ts";
import { paletteIcon, toolIcon } from "#client/tools/icon.ts";
import { isDrawingTool, isWipingTool, type Tool, type ToolInHand } from "#client/tools/toolbox.ts";
import { COLOURS, DRAWING_TOOLS, STRENGTHS, WIPING_TOOLS } from "#modules/chalk/shapes.ts";

const TOOL_NAMES: Record<Tool, string> = {
	chalk: "Chalk",
	drop: "Drop",
	pencil: "Pencil",
	side: "Side",
	smudge: "Finger",
	spray: "Spray",
	stars: "Dust",
	wiper: "Wiper",
};
const STRENGTH_NAMES = { 1: "Light", 2: "Medium", 3: "Strong" };
const STRENGTH_DOT_PX = { 1: 7, 2: 14, 3: 23 };

type HandChanged<M> = (hand: ToolInHand) => M;

// The stylesheet draws this icon: a dot of colour, or a wiper.
function plainIcon<M>(h: Html.H<M>) {
	return h.i;
}

function selectTool(hand: ToolInHand, tool: Tool): ToolInHand {
	if (tool === "wiper") {
		return { ...hand, lastTool: tool, strength: 1, tool };
	}
	const isSameKind = hand.tool !== "none" && isDrawingTool(tool) === isDrawingTool(hand.tool);
	return { ...hand, lastTool: tool, strength: isSameKind ? hand.strength : 2, tool };
}

function selectColour(hand: ToolInHand, colour: ToolInHand["colour"]): ToolInHand {
	return { ...(isWipingTool(hand.tool) ? selectTool(hand, "chalk") : hand), colour };
}

function toolChoices<M>(h: Html.H<M>, hand: ToolInHand, handChanged: HandChanged<M>) {
	return h.div.class("tool-choices").children(
		[...DRAWING_TOOLS, ...WIPING_TOOLS].map((tool) =>
			Button(h, TOOL_NAMES[tool], { icon: (icon) => toolIcon(icon, tool), variant: "ghost" })
				.key(tool)
				.attr("aria-pressed", `${hand.tool === tool}`)
				.on("click", handChanged(selectTool(hand, tool))),
		),
	);
}

function colourChoices<M>(h: Html.H<M>, hand: ToolInHand, handChanged: HandChanged<M>) {
	return h.div
		.key("colours")
		.class("colour-choices", isWipingTool(hand.tool) && "is-unused")
		.attrs({ "aria-label": "Colour", role: "group" })
		.children(
			COLOURS.map((colour) =>
				IconButton(h, colour, { icon: plainIcon })
					.key(colour)
					.attr("aria-pressed", `${hand.colour === colour}`)
					.style({ "--chalk-colour": CHALK_COLOURS[colour] })
					.on("click", handChanged(selectColour(hand, colour))),
			),
		);
}

function strengthChoices<M>(h: Html.H<M>, hand: ToolInHand, handChanged: HandChanged<M>) {
	const isWiper = hand.tool === "wiper";
	return h.div
		.key("strengths")
		.class("strength-choices", isWiper && "is-for-wiper")
		.attrs({ "aria-label": "Strength", role: "group" })
		.children(
			STRENGTHS.map((strength) =>
				IconButton(h, STRENGTH_NAMES[strength], { icon: plainIcon })
					.key(`${strength}`)
					.attr("aria-pressed", `${hand.strength === strength}`)
					.style(isWiper ? { "--wiper-opacity": `${strength / STRENGTHS.length}` } : { "--dot-size": `${STRENGTH_DOT_PX[strength]}px` })
					.on("click", handChanged({ ...hand, strength })),
			),
		);
}

function toolbox<M>(h: Html.H<M>, hand: ToolInHand, handChanged: HandChanged<M>) {
	return h.div
		.class("toolbox")
		.style({ "--chalk-colour": CHALK_COLOURS[hand.colour] })
		.children(toolChoices(h, hand, handChanged), colourChoices(h, hand, handChanged), strengthChoices(h, hand, handChanged));
}

// The round draw button, and while a tool is in hand a smaller one that opens the toolbox. Pressing the draw button again puts the tool down, so that
// a finger scrolls the page instead of drawing. The ring around it shows how many more saves the visitor's rate limit allows.
export function toolbar<M>(h: Html.H<M>, hand: ToolInHand, rateLimit: typeof RateLimit.Type, handChanged: HandChanged<M>) {
	const isHolding = hand.tool !== "none";
	return h.div
		.key("toolbar")
		.class("toolbar")
		.children(
			isHolding
				&& Popover(
					h,
					"Tools",
					{ button: IconButton(h, "Other tools and colours", { icon: paletteIcon }).key("open-toolbox").class("open-toolbox-button") },
					() => toolbox(h, hand, handChanged),
				),
			Button(h, isHolding ? "done" : "draw", { icon: (icon) => toolIcon(icon, hand.lastTool), variant: "ghost" })
				.key("draw")
				.class("draw-button", rateLimit.isUsedUp && "is-out-of-tokens")
				.attr("aria-pressed", `${isHolding}`)
				.on("click", handChanged({ ...hand, tool: isHolding ? "none" : hand.lastTool })),
			tokenRing(h, rateLimit),
		);
}
