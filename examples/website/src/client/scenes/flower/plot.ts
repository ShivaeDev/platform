import { type Cause, Schema } from "effect";
import { Command, Mount, Subscription, UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { Button } from "@shivaedev/kit/Button.ts";
import { messageAfter } from "#client/messageAfter.ts";
import { AppOrder } from "#client/scenes/AppOrder.ts";
import { extendLastPetal, type Petal, startPetal, turnTapIntoPetal } from "#client/scenes/flower/petals.ts";
import { flowerStage } from "#client/scenes/flower/stage.ts";
import { RingTouch, trackRingPointer } from "#client/scenes/flower/trackRingPointer.ts";
import { flowerHeadline, flowerPrompt } from "#client/scenes/flower/words.ts";
import { sheetFrame } from "#client/sheetFrame.ts";
import { Flower, Petals } from "#modules/chalk/Flower.ts";
import { COLOURS, PublicCreature } from "#modules/chalk/shapes.ts";

export const Events = UiSchema.TaggedEnum({ FlowerPlanted: { slicesLeft: Schema.Int } });
const Message = UiSchema.TaggedEnum({
	FlowerSaved: { creature: PublicCreature, slicesLeft: Schema.Int },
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
export function flowerPlot<A extends { readonly creature: typeof PublicCreature.Type; readonly slicesLeft: number }, R>(
	saveFlower: (petals: typeof Petals.Type, isGuest: boolean) => Command.Unmatched<A, Cause.Cause<unknown>, R, "Effect">,
) {
	return Html.component({
		events: Events,
		message: Message,
		model: Schema.Struct({
			creature: Schema.NullOr(PublicCreature),
			hasUnsavedStroke: Schema.Boolean,
			isBlooming: Schema.Boolean,
			isDrawing: Schema.Boolean,
			isPlanted: Schema.Boolean,
			isRevealed: Schema.Boolean,
			isSaving: Schema.Boolean,
			petals: Schema.NullOr(Petals),
			strokeCount: Schema.Int,
		}),
		name: "FlowerPlot",
		props: Schema.Struct({ colour: Schema.Literals(COLOURS), isGuest: Schema.Boolean, order: AppOrder, savedFlowers: SavedFlowers }),
	}).make({
		init: () => ({
			creature: null,
			hasUnsavedStroke: false,
			isBlooming: false,
			isDrawing: false,
			isPlanted: false,
			isRevealed: false,
			isSaving: false,
			petals: null,
			strokeCount: 0,
		}),
		subscriptions: ({ model }) => [
			model.hasUnsavedStroke
				&& !model.isDrawing
				&& !model.isSaving
				&& Subscription.make("pause", model.strokeCount, () => messageAfter(PAUSE_BEFORE_SAVE, Message.PausedDrawing())),
			model.isPlanted && !model.isRevealed && !model.isDrawing && Subscription.make("reveal", messageAfter(TIME_UNTIL_REVEAL, Message.RevealDue())),
		],
		update: {
			FlowerSaved: ($, { creature, slicesLeft }) =>
				$.evolve({ creature, isPlanted: true, isSaving: false }).emit(Events.FlowerPlanted({ slicesLeft })),
			PausedDrawing: ($) =>
				$.evolve({ hasUnsavedStroke: false, isBlooming: true, isSaving: true }).run(
					saveFlower(petalsToShow($.model.petals, $.props.savedFlowers), $.props.isGuest).pipe(
						Command.match({ onFailure: () => Message.SaveFailed(), onSuccess: Message.FlowerSaved }),
					),
				),
			PressedDrawAgain: ($) => $.evolve({ hasUnsavedStroke: false, isBlooming: false, isPlanted: false, isRevealed: false, petals: [] }),
			PressedKeyOnRing: ($) =>
				$.evolve({
					hasUnsavedStroke: true,
					petals: turnTapIntoPetal(startPetal(petalsToShow($.model.petals, $.props.savedFlowers), $.props.colour, TOP_OF_RING)),
					strokeCount: (count) => count + 1,
				}),
			RevealDue: ($) => $.evolve({ isRevealed: true }),
			RingTouched: ($, { touch }) => {
				const petals = applyTouch(petalsToShow($.model.petals, $.props.savedFlowers), $.props.colour, touch);
				return touch.phase === "up"
					? $.evolve({ hasUnsavedStroke: true, isDrawing: false, petals, strokeCount: (count) => count + 1 })
					: $.evolve({ isDrawing: true, petals });
			},
			SaveFailed: ($) => $.evolve({ isSaving: false }),
		},
		view: (h, { creature, isBlooming, petals, strokeCount, ...model }) => {
			const { order, savedFlowers } = h.props;
			const { ownFlower, newest: newestFlowers } = savedFlowers;
			const isReturning = petals === null && ownFlower !== null;
			const [isPlanted, isRevealed] = [model.isPlanted || isReturning, model.isRevealed || isReturning];
			const flowerPetals = petalsToShow(petals, savedFlowers);
			return h.div
				.class(
					"scene-content",
					flowerPetals.length > 0 && "is-started",
					(isBlooming || isReturning) && "is-blooming",
					isPlanted && "is-planted",
					isRevealed && "is-revealed",
				)
				.children(
					flowerHeadline(h, isRevealed),
					sheetFrame(h, "flower-stage").children(
						flowerStage(h, {
							hasDust: isBlooming && !isRevealed,
							newestFlowers,
							ownCreature: creature ?? ownFlower?.creature,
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
