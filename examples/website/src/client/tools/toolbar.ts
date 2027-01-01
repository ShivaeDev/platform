import type { Html } from "effect/ui/html";
import { Button } from "@shivaedev/kit/Button.ts";
import { IconButton } from "@shivaedev/kit/IconButton.ts";
import { Popover } from "@shivaedev/kit/Popover.ts";
import { type Bucket, rim } from "#client/bucket.ts";
import { INK } from "#client/ink.ts";
import { palette, toolIcon } from "#client/tools/icon.ts";
import { type Held, isChalk, isWiper, type Tool } from "#client/tools/toolbox.ts";
import { CHALKS, COLOURS, STRENGTHS, WIPERS } from "#modules/chalk/shapes.ts";

const NAMES: Record<Tool, string> = {
	chalk: "Chalk",
	drop: "Drop",
	pencil: "Pencil",
	side: "Side",
	smudge: "Finger",
	spray: "Spray",
	stars: "Dust",
	wiper: "Wiper",
};
const SIZES = { 1: 7, 2: 14, 3: 23 };
const STRONG = { 1: "Light", 2: "Medium", 3: "Strong" };

function dot<M>(h: Html.H<M>) {
	return h.i;
}

function takes(hand: Held, tool: Tool): Held {
	const isAlike = isChalk(tool) === isChalk(hand.tool) && hand.tool !== "none";
	const usual = tool === "wiper" ? 1 : 2;
	return { ...hand, last: tool, strength: isAlike && tool !== "wiper" ? hand.strength : usual, tool };
}

function colours<M>(h: Html.H<M>, hand: Held, takesUp: (hand: Held) => M) {
	return h.div
		.key("colours")
		.class("colours", isWiper(hand.tool) && "idle")
		.attrs({ "aria-label": "Colour", role: "group" })
		.children(
			COLOURS.map((colour) =>
				IconButton(h, colour, { icon: dot })
					.key(colour)
					.attr("aria-pressed", `${hand.colour === colour}`)
					.style({ "--ink": INK[colour] })
					.on("click", takesUp(isWiper(hand.tool) ? { colour, last: "chalk", strength: 2, tool: "chalk" } : { ...hand, colour })),
			),
		);
}

function strengths<M>(h: Html.H<M>, hand: Held, takesUp: (hand: Held) => M) {
	return h.div
		.key("strengths")
		.class("strengths", hand.tool === "wiper" && "felts")
		.attrs({ "aria-label": "Strength", role: "group" })
		.children(
			STRENGTHS.map((strength) =>
				IconButton(h, STRONG[strength], { icon: dot })
					.key(`${strength}`)
					.attr("aria-pressed", `${hand.strength === strength}`)
					.style(hand.tool === "wiper" ? { "--felt": `${strength / 3}` } : { "--size": `${SIZES[strength]}px` })
					.on("click", takesUp({ ...hand, strength })),
			),
		);
}

// Everything to draw and to wipe with.
function box<M>(h: Html.H<M>, hand: Held, takesUp: (hand: Held) => M) {
	return h.div
		.class("toolbox")
		.style({ "--chalk": INK[hand.colour] })
		.children(
			h.div.class("pots").children(
				[...CHALKS, ...WIPERS].map((tool) =>
					Button(h, NAMES[tool], { icon: (icon) => toolIcon(icon, tool), variant: "ghost" })
						.key(tool)
						.attr("aria-pressed", `${hand.tool === tool}`)
						.on("click", takesUp(takes(hand, tool))),
				),
			),
			colours(h, hand, takesUp),
			strengths(h, hand, takesUp),
		);
}

// One button for the thumb. The tool lies down again at a second press, and then a finger scrolls the page. Its rim is the bucket of tokens.
export function toolbar<M>(h: Html.H<M>, hand: Held, bucket: typeof Bucket.Type, takesUp: (hand: Held) => M) {
	const isHolding = hand.tool !== "none";
	return h.div
		.key("toolbar")
		.class("toolbar", isHolding && "holding")
		.style({ "--chalk": INK[hand.colour] })
		.children(
			isHolding
				&& Popover(h, "Tools", { button: IconButton(h, "Other tools and colours", { icon: palette }).key("more").class("more") }, () =>
					box(h, hand, takesUp),
				),
			Button(h, isHolding ? "done" : "draw", { icon: (icon) => toolIcon(icon, hand.last), variant: "ghost" })
				.key("round")
				.class("round", bucket.isEmpty && "dry")
				.attr("aria-pressed", `${isHolding}`)
				.on("click", takesUp({ ...hand, tool: isHolding ? "none" : hand.last })),
			rim(h, bucket),
		);
}
