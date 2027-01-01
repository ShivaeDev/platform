import { Effect, Schema } from "effect";
import type * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { Command, Mount, Subscription, UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { send } from "@shivaedev/client/ui/send.ts";
import { backoff } from "@shivaedev/errors/backoff.ts";
import { Button } from "@shivaedev/kit/Button.ts";
import type { Api } from "#client/Api.ts";
import { messageAfter } from "#client/messageAfter.ts";
import { AppOrder } from "#client/scenes/AppOrder.ts";
import { extendLastPetal, type Petal, startPetal, turnTapIntoPetal } from "#client/scenes/flower/petals.ts";
import { flowerStage } from "#client/scenes/flower/stage.ts";
import { RingTouch, trackRingPointer } from "#client/scenes/flower/trackRingPointer.ts";
import { flowerHeadline, flowerPrompt } from "#client/scenes/flower/words.ts";
import { sheetFrame } from "#client/sheetFrame.ts";
import { Flower, Petals } from "#modules/chalk/Flower.ts";
import { COLOURS } from "#modules/chalk/shapes.ts";

export const Events = UiSchema.TaggedEnum({ FlowerPlanted: { savesLeft: Schema.Int } });
const Message = UiSchema.TaggedEnum({
	FlowerSaved: { savesLeft: Schema.Int },
	PausedDrawing: {},
	PressedDrawAgain: {},
	PressedKeyOnRing: {},
	RevealDue: {},
	RingTouched: { touch: RingTouch },
	SaveFailed: {},
});

const SavedFlowers = Schema.Struct({ newest: Schema.Array(Flower), ownFlower: Schema.NullOr(Flower) });

const PAUSE_BEFORE_SAVE = "380 millis";
const TIME_UNTIL_REVEAL = "3 seconds";
const TOP_OF_RING = [0, -800] as const;

function petalsToShow(petals: typeof Petals.Type | null, { ownFlower }: typeof SavedFlowers.Type) {
	return petals ?? ownFlower?.petals ?? [];
}

function applyTouch(petals: readonly Petal[], colour: Petal["colour"], { at, phase }: typeof RingTouch.Type) {
	switch (phase) {
		case "down":
			return startPetal(petals, colour, at);
		case "move":
			return extendLastPetal(petals, at);
		case "up":
			return turnTapIntoPetal(petals);
	}
}

// The flower scene. The visitor draws a flower in a ring, and a short pause saves ("plants") it. The picture then shows that this logged them in and
// saved their flower, and a moment later the headline reveals that they have just used Platform. Somebody who returns continues with their flower.
// Every session on this site is a guest session, so `becomeGuest` starts one for a visitor who has none yet. Saving is retried for a few minutes, in
// case they draw while offline.
export function flowerPlot({ visitor }: Api, becomeGuest: Effect.Effect<unknown, unknown, AtomRegistry.AtomRegistry>) {
	function saveFlower({ isGuest, petals }: { readonly isGuest: boolean; readonly petals: typeof Petals.Type }) {
		return Effect.andThen(isGuest ? Effect.void : becomeGuest, visitor.plantFlower.run({ petals })).pipe(
			Effect.retry({ schedule: backoff("1 second", "15 seconds"), times: 20 }),
		);
	}
	return Html.component({
		events: Events,
		message: Message,
		model: Schema.Struct({
			hasUnsavedStroke: Schema.Boolean,
			isDrawing: Schema.Boolean,
			isSaving: Schema.Boolean,
			petals: Schema.NullOr(Petals),
			stage: Schema.Literals(["empty", "blooming", "planted", "revealed"]),
			strokeCount: Schema.Int,
		}),
		name: "FlowerPlot",
		props: Schema.Struct({ colour: Schema.Literals(COLOURS), isGuest: Schema.Boolean, order: AppOrder, savedFlowers: SavedFlowers }),
	}).make({
		init: () => ({ hasUnsavedStroke: false, isDrawing: false, isSaving: false, petals: null, stage: "empty", strokeCount: 0 }),
		subscriptions: ({ model }) => [
			model.hasUnsavedStroke
				&& !model.isDrawing
				&& !model.isSaving
				&& Subscription.make("pause", model.strokeCount, () => messageAfter(PAUSE_BEFORE_SAVE, Message.PausedDrawing())),
			model.stage === "planted" && !model.isDrawing && Subscription.make("reveal", messageAfter(TIME_UNTIL_REVEAL, Message.RevealDue())),
		],
		update: {
			FlowerSaved: ($, { savesLeft }) =>
				$.evolve({ isSaving: false, stage: (stage) => (stage === "blooming" ? "planted" : stage) }).emit(Events.FlowerPlanted({ savesLeft })),
			PausedDrawing: ($) =>
				$.evolve({ hasUnsavedStroke: false, isSaving: true, stage: (stage) => (stage === "empty" ? "blooming" : stage) }).run(
					send(saveFlower, { isGuest: $.props.isGuest, petals: petalsToShow($.model.petals, $.props.savedFlowers) }).pipe(
						Command.match({ onFailure: () => Message.SaveFailed(), onSuccess: Message.FlowerSaved }),
					),
				),
			PressedDrawAgain: ($) => $.evolve({ hasUnsavedStroke: false, petals: [], stage: "empty" }),
			PressedKeyOnRing: ($) =>
				$.evolve({
					hasUnsavedStroke: true,
					petals: turnTapIntoPetal(startPetal(petalsToShow($.model.petals, $.props.savedFlowers), $.props.colour, TOP_OF_RING)),
					strokeCount: (count) => count + 1,
				}),
			RevealDue: ($) => $.evolve({ stage: "revealed" }),
			RingTouched: ($, { touch }) => {
				const petals = applyTouch(petalsToShow($.model.petals, $.props.savedFlowers), $.props.colour, touch);
				return touch.phase === "up"
					? $.evolve({ hasUnsavedStroke: true, isDrawing: false, petals, strokeCount: (count) => count + 1 })
					: $.evolve({ isDrawing: true, petals });
			},
			SaveFailed: ($) => $.evolve({ isSaving: false }),
		},
		view: (h, { petals, stage, strokeCount }) => {
			const { order, savedFlowers } = h.props;
			const { ownFlower, newest: newestFlowers } = savedFlowers;
			const isReturning = petals === null && ownFlower !== null;
			const isRevealed = isReturning || stage === "revealed";
			const isPlanted = isRevealed || stage === "planted";
			const isBlooming = isPlanted || stage === "blooming";
			const flowerPetals = petalsToShow(petals, savedFlowers);
			return h.div
				.class(
					"scene-content",
					flowerPetals.length > 0 && "is-started",
					isBlooming && "is-blooming",
					isPlanted && "is-planted",
					isRevealed && "is-revealed",
				)
				.children(
					flowerHeadline(h, isRevealed),
					sheetFrame(h, "flower-stage").children(
						flowerStage(h, {
							hasDust: isBlooming && !isRevealed,
							newestFlowers,
							ownCreature: ownFlower?.creature,
							petals: flowerPetals,
							strokeCount,
						}),
						h.div
							.class("flower-touch-area")
							.attrs({ "aria-label": "Draw your flower", role: "button", tabindex: "0" })
							.onMount(trackRingPointer().pipe(Mount.map((touch) => Message.RingTouched({ touch }))))
							.on("keydown", ({ key }) => (key === "Enter" || key === " " ? Message.PressedKeyOnRing() : undefined), { preventDefault: true }),
						isRevealed && Button(h, "draw again", { variant: "ghost" }).class("draw-again").on("click", Message.PressedDrawAgain()),
					),
					flowerPrompt(h, isRevealed, order),
				);
		},
	});
}
