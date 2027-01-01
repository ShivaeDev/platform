import { Schema } from "effect";
import { Mount, UiSchema } from "effect/ui";
import { Html, HtmlMount, HtmlSubscription } from "effect/ui/html";
import { Button } from "@shivaedev/kit/Button.ts";
import { art } from "#client/scenes/art.ts";
import { beetle, crawler } from "#client/scenes/bugs/beetle.ts";
import { daisy } from "#client/scenes/bugs/daisy.ts";
import { fixNote } from "#client/scenes/bugs/fixNote.ts";
import { AGENT_AT, GROUND, Plot, SIGNS } from "#client/scenes/bugs/plot.ts";
import { flooded, START, sent, skipped, stepped } from "#client/scenes/bugs/stepped.ts";
import { trap } from "#client/scenes/bugs/trap.ts";
import { fitted } from "#client/scenes/fitted.ts";
import { appName, isOwn, Order } from "#client/scenes/order.ts";
import { sheetOf } from "#client/sheetOf.ts";

const Message = UiSchema.TaggedEnum({
	CameIntoView: { isIn: Schema.Boolean },
	Passed: { seconds: Schema.Number },
	PressedMore: {},
	PressedSend: {},
	Stilled: { isStill: Schema.Boolean },
});

const LONGEST = 0.04;
const BANG = Array.from({ length: 18 }, (_, index) => {
	const [reach, way] = [index % 2 === 1 ? 20 : 44 + ((index * 13) % 16), (index * Math.PI) / 9];
	return `${Math.round(reach * Math.cos(way))} ${Math.round(reach * Math.sin(way))}`;
}).join("L");

function agent<M>(h: Html.H<M>) {
	return h.g.children(
		h.g
			.attr("transform", `translate(${AGENT_AT} ${GROUND}) scale(1.1)`)
			.children(art(h, "agent"), art(h, "agent-smiles"), art(h, "agent-types").class("types")),
		art(h, "laptop").attr("transform", `translate(${AGENT_AT + 33} ${GROUND}) scale(.88)`),
	);
}

// The agent writes bugs and they eat the app. One press sends in Quality, which eats the bugs and tells the agent how to repair them.
export const Bugs = Html.component({
	message: Message,
	model: Schema.Struct({ isIn: Schema.Boolean, isStill: Schema.Boolean, plot: Plot }),
	name: "Bugs",
	props: Schema.Struct({ order: Order }),
}).make({
	init: () => ({ isIn: false, isStill: false, plot: START }),
	subscriptions: ({ model }) => [
		HtmlSubscription.onMediaQuery("(prefers-reduced-motion: reduce)", (isStill) => Message.Stilled({ isStill })),
		model.isIn && !model.isStill && HtmlSubscription.onAnimationFrame((delta) => Message.Passed({ seconds: Math.min(LONGEST, delta / 1000) })),
	],
	update: {
		CameIntoView: ($, { isIn }) => $.evolve({ isIn }),
		Passed: ($, { seconds }) => $.evolve({ plot: (plot) => stepped(plot, seconds) }),
		PressedMore: ($) => $.evolve({ plot: (plot) => ($.model.isStill ? skipped(flooded(plot), 3) : flooded(plot)) }),
		PressedSend: ($) => $.evolve({ plot: (plot) => ($.model.isStill ? skipped(sent(plot), 3) : sent(plot)) }),
		Stilled: ($, { isStill }) => $.evolve({ isStill, plot: (plot) => (isStill && plot === START ? skipped(plot, 6) : plot) }),
	},
	view: (h, { plot }) => {
		const { bangs, bites, bugs, fix, time } = plot;
		const { order } = h.props;
		const isSafe = bites > 0;
		const told = fix === null ? undefined : SIGNS[fix.sign];
		return h.div.class("content").children(
			sheetOf(h, "bugs-words").children(
				h.h2
					.key(isSafe ? "safe" : "mess")
					.class(isSafe && "thumps")
					.children(
						isSafe
							? ["Quality", h.br, "eats them.", h.small("Comes with Platform.")]
							: [
									"Your agent",
									h.br,
									"writes b",
									h.svg.class("letter").attrs({ "aria-label": "u", role: "img", viewBox: "-26 -34 62 38" }).children(beetle(h)),
									"gs.",
								],
					),
				Button(h, isSafe ? "More bugs" : "Send in Quality")
					.class("send", !isSafe && "beats")
					.on("click", isSafe ? Message.PressedMore() : Message.PressedSend()),
			),
			sheetOf(h, "bugs-stage")
				.onMount(HtmlMount.OnScreen({ threshold: 0.35 }).pipe(Mount.map((isIn) => Message.CameIntoView({ isIn }))))
				.children(
					h.svg
						.class(bites % 2 === 1 ? "jolts" : bites > 0 && "jolts-again")
						.attrs({
							"aria-label": "An agent writes bugs. They walk to a flower, which is your app, and eat it, until a plant called Quality eats them.",
							role: "img",
							"text-anchor": "middle",
							viewBox: "0 0 376 372",
						})
						.children(
							h.g
								.key("name")
								.class("labels")
								.children(
									fitted(h, isOwn(order) ? appName(order) : "your app", { room: 112, size: 15 }).attrs({ "text-anchor": "end", x: "296", y: "352" }),
								),
							daisy(h, plot),
							h.lazy(agent),
							trap(h, plot),
							h.g.key("bugs").children(bugs.map((bug) => crawler(h, bug, time))),
							h.g.key("bangs").children(
								bangs.map(({ key, x, y }) =>
									h.path
										.key(`${key}`)
										.class("bang")
										.attrs({ d: `M${BANG}Z`, transform: `translate(${x} ${y})` }),
								),
							),
							told !== undefined && h.g.key(`fix-${fix?.at}`).children(h.lazy(fixNote, told)),
						),
				),
		);
	},
});
