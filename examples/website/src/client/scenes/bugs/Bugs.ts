import { Schema } from "effect";
import { Mount, UiSchema } from "effect/ui";
import { Html, HtmlMount, HtmlSubscription } from "effect/ui/html";
import { Button } from "@shivaedev/kit/Button.ts";
import { AppOrder, appName, isOwnWish } from "#client/scenes/AppOrder.ts";
import { art } from "#client/scenes/art.ts";
import { addBugWave, advanceGarden, fastForwardGarden, INITIAL_GARDEN, sendTrap } from "#client/scenes/bugs/advanceGarden.ts";
import { beetle, beetleInGarden } from "#client/scenes/bugs/beetle.ts";
import { daisy } from "#client/scenes/bugs/daisy.ts";
import { fixNote } from "#client/scenes/bugs/fixNote.ts";
import { flytrap } from "#client/scenes/bugs/flytrap.ts";
import { AGENT_X, BUG_SIGNS, Garden, GROUND_Y } from "#client/scenes/bugs/Garden.ts";
import { fittedText } from "#client/scenes/fittedText.ts";
import { sheetFrame } from "#client/sheetFrame.ts";

const Message = UiSchema.TaggedEnum({
	FramePassed: { seconds: Schema.Number },
	PressedMoreBugs: {},
	PressedSendQuality: {},
	ReducedMotionChanged: { isMotionReduced: Schema.Boolean },
	VisibilityChanged: { isVisible: Schema.Boolean },
});

const MAX_FRAME_SECONDS = 0.04;
const STAR_CORNERS = 18;
const STAR_PATH = `M${Array.from({ length: STAR_CORNERS }, (_, index) => {
	const isInnerCorner = index % 2 === 1;
	const radius = isInnerCorner ? 20 : 44 + ((index * 13) % 16);
	const angle = (index * 2 * Math.PI) / STAR_CORNERS;
	return `${Math.round(radius * Math.cos(angle))} ${Math.round(radius * Math.sin(angle))}`;
}).join("L")}Z`;

function agentAtLaptop<M>(h: Html.H<M>) {
	return h.g.children(
		h.g
			.attr("transform", `translate(${AGENT_X} ${GROUND_Y}) scale(1.1)`)
			.children(art(h, "agent"), art(h, "agent-smiles"), art(h, "agent-types").class("typing-hands")),
		art(h, "laptop").attr("transform", `translate(${AGENT_X + 33} ${GROUND_Y}) scale(.88)`),
	);
}

function headline<M>(h: Html.H<M>, hasTrapBitten: boolean) {
	if (hasTrapBitten) {
		return h.h2.key("quality").class("landing-headline").children("Quality", h.br, "eats them.", h.small("Comes with Platform."));
	}
	const bugAsLetterU = h.svg.class("headline-bug").attrs({ "aria-label": "u", role: "img", viewBox: "-26 -34 62 38" }).children(beetle(h));
	return h.h2.key("bugs").children("Your agent", h.br, "writes b", bugAsLetterU, "gs.");
}

function stage<M>(h: Html.H<M>, garden: Garden, order: typeof AppOrder.Type) {
	const { biteCount, biteFlashes, bugs, time } = garden;
	const fixNoteSign = garden.fixNote === null ? undefined : BUG_SIGNS[garden.fixNote.signIndex];
	const appLabel = fittedText(h, isOwnWish(order) ? appName(order) : "your app", { maxFontSize: 15, maxWidth: 112 });
	return h.svg
		.class(biteCount > 0 && (biteCount % 2 === 1 ? "is-jolted-by-odd-bite" : "is-jolted-by-even-bite"))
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
				.children(appLabel.attrs({ "text-anchor": "end", x: "296", y: "352" })),
			daisy(h, garden),
			h.lazy(agentAtLaptop),
			flytrap(h, garden),
			h.g.key("bugs").children(bugs.map((bug) => beetleInGarden(h, bug, time))),
			h.g.key("bite-flashes").children(
				biteFlashes.map(({ key, x, y }) =>
					h.path
						.key(`${key}`)
						.class("bite-flash")
						.attrs({ d: STAR_PATH, transform: `translate(${x} ${y})` }),
				),
			),
			fixNoteSign !== undefined && h.g.key(`fix-note-${garden.fixNote?.shownAt}`).children(h.lazy(fixNote, fixNoteSign)),
		);
}

function showPressResult(garden: Garden, isMotionReduced: boolean) {
	return isMotionReduced ? fastForwardGarden(garden, 3) : garden;
}

// The scene of the page that explains Quality, Platform's package of code checks. Bugs that an agent writes eat a flower, which is the visitor's app,
// and a button sends in Quality, a flytrap plant that eats the bugs. Later the same button brings more bugs.
export const Bugs = Html.component({
	message: Message,
	model: Schema.Struct({ garden: Garden, isMotionReduced: Schema.Boolean, isVisible: Schema.Boolean }),
	name: "Bugs",
	props: Schema.Struct({ order: AppOrder }),
}).make({
	init: () => ({ garden: INITIAL_GARDEN, isMotionReduced: false, isVisible: false }),
	subscriptions: ({ model }) => [
		HtmlSubscription.onMediaQuery("(prefers-reduced-motion: reduce)", (isMotionReduced) => Message.ReducedMotionChanged({ isMotionReduced })),
		model.isVisible
			&& !model.isMotionReduced
			&& HtmlSubscription.onAnimationFrame((milliseconds) => Message.FramePassed({ seconds: Math.min(MAX_FRAME_SECONDS, milliseconds / 1000) })),
	],
	update: {
		FramePassed: ($, { seconds }) => $.evolve({ garden: (garden) => advanceGarden(garden, seconds) }),
		PressedMoreBugs: ($) => $.evolve({ garden: (garden) => showPressResult(addBugWave(garden), $.model.isMotionReduced) }),
		PressedSendQuality: ($) => $.evolve({ garden: (garden) => showPressResult(sendTrap(garden), $.model.isMotionReduced) }),
		// The garden never moves for these visitors, so they start with a picture in which the bugs are already busy.
		ReducedMotionChanged: ($, { isMotionReduced }) =>
			$.evolve({
				garden: (garden) => (isMotionReduced && garden === INITIAL_GARDEN ? fastForwardGarden(garden, 6) : garden),
				isMotionReduced,
			}),
		VisibilityChanged: ($, { isVisible }) => $.evolve({ isVisible }),
	},
	view: (h, { garden }) => {
		const hasTrapBitten = garden.biteCount > 0;
		return h.div.class("scene-content").children(
			sheetFrame(h, "bugs-words").children(
				headline(h, hasTrapBitten),
				Button(h, hasTrapBitten ? "More bugs" : "Send in Quality")
					.class("bugs-button", !hasTrapBitten && "is-calling")
					.on("click", hasTrapBitten ? Message.PressedMoreBugs() : Message.PressedSendQuality()),
			),
			sheetFrame(h, "bugs-stage")
				.onMount(HtmlMount.OnScreen({ threshold: 0.35 }).pipe(Mount.map((isVisible) => Message.VisibilityChanged({ isVisible }))))
				.children(stage(h, garden, h.props.order)),
		);
	},
});
