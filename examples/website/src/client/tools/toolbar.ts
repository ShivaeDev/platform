import type { Html } from "effect/ui/html";
import { Button } from "@shivaedev/kit/Button.ts";
import { IconButton } from "@shivaedev/kit/IconButton.ts";
import { INK } from "#client/ink.ts";
import { toolIcon } from "#client/tools/icon.ts";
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
	if (tool === hand.tool) {
		return { ...hand, tool: "none" };
	}
	const isAlike = isChalk(tool) === isChalk(hand.tool) && hand.tool !== "none";
	const usual = tool === "wiper" ? 1 : 2;
	return { ...hand, strength: isAlike && tool !== "wiper" ? hand.strength : usual, tool };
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
					.on("click", takesUp(isWiper(hand.tool) ? { colour, strength: 2, tool: "chalk" } : { ...hand, colour })),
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

// Everything to draw and to wipe with. The tool in use lies down again at a second press, and then a finger scrolls the page.
export function toolbar<M>(h: Html.H<M>, hand: Held, takesUp: (hand: Held) => M) {
	return h.div
		.key("toolbar")
		.class("toolbar")
		.attrs({ "aria-label": "Tools", role: "toolbar" })
		.style({ "--chalk": INK[hand.colour] })
		.children(
			hand.tool !== "none" && colours(h, hand, takesUp),
			h.div
				.key("pots")
				.class("pots")
				.children(
					[...CHALKS, ...WIPERS].map((tool) =>
						Button(h, NAMES[tool], { icon: (icon) => toolIcon(icon, tool), variant: "ghost" })
							.key(tool)
							.attr("aria-pressed", `${hand.tool === tool}`)
							.on("click", takesUp(takes(hand, tool))),
					),
				),
			hand.tool !== "none" && strengths(h, hand, takesUp),
		);
}
