import type { Html } from "effect/ui/html";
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
				h.button
					.key(colour)
					.attrs({ "aria-label": colour, "aria-pressed": `${hand.colour === colour}`, title: colour, type: "button" })
					.style({ background: INK[colour] })
					.on("click", takesUp(isWiper(hand.tool) ? { colour, strength: 2, tool: "chalk" } : { ...hand, colour })),
			),
		);
}

function strengths<M>(h: Html.H<M>, hand: Held, takesUp: (hand: Held) => M) {
	return h.div
		.key("strengths")
		.class("strengths", hand.tool === "wiper" && "wipes")
		.attrs({ "aria-label": "Strength", role: "group" })
		.children(
			STRENGTHS.map((strength) =>
				h.button
					.key(`${strength}`)
					.class("pick")
					.attrs({ "aria-label": STRONG[strength], "aria-pressed": `${hand.strength === strength}`, title: STRONG[strength], type: "button" })
					.on("click", takesUp({ ...hand, strength }))
					.children(h.i.style(hand.tool === "wiper" ? { opacity: `${strength / 3}` } : { "--size": `${SIZES[strength]}px` })),
			),
		);
}

// Everything to draw and to wipe with. The tool in use lies down again at a second press, and then a finger scrolls the page.
export function toolbar<M>(h: Html.H<M>, hand: Held, takesUp: (hand: Held) => M) {
	return h.div
		.key("toolbar")
		.class("toolbar")
		.attrs({ "aria-label": "Tools", role: "toolbar" })
		.children(
			hand.tool !== "none" && colours(h, hand, takesUp),
			h.div
				.key("pots")
				.class("pots")
				.children(
					[...CHALKS, ...WIPERS].map((tool) =>
						h.button
							.key(tool)
							.class("pick")
							.attrs({ "aria-pressed": `${hand.tool === tool}`, type: "button" })
							.on("click", takesUp(takes(hand, tool)))
							.children(toolIcon(h, tool), NAMES[tool]),
					),
				),
			hand.tool !== "none" && strengths(h, hand, takesUp),
		);
}
