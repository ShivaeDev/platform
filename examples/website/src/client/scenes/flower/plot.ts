import { type Cause, Schema, Stream } from "effect";
import { Command, Mount, Subscription, UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { Button } from "@shivaedev/kit/Button.ts";
import { CopyPrompt } from "#client/scenes/CopyPrompt.ts";
import { begun, finished, longer } from "#client/scenes/flower/petals.ts";
import { ringPointer } from "#client/scenes/flower/ringPointer.ts";
import { flowerStage } from "#client/scenes/flower/stage.ts";
import { Order, promptOf, wished } from "#client/scenes/order.ts";
import { sheetOf } from "#client/sheetOf.ts";
import { Flower, Petals } from "#modules/chalk/Flower.ts";
import { COLOURS, Face } from "#modules/chalk/shapes.ts";

export const Events = UiSchema.TaggedEnum({ Planted: { left: Schema.Int } });
const Message = UiSchema.TaggedEnum({
	Planted: { by: Face, left: Schema.Int },
	PressedAgain: {},
	PressedRing: {},
	Refused: {},
	Rested: {},
	Told: {},
	Touched: { touch: Schema.Any },
});

const Bed = Schema.Struct({ mine: Schema.NullOr(Flower), newest: Schema.Array(Flower) });

// Who comes back and draws on goes on with the flower that they have.
function drawn(petals: typeof Petals.Type | null, { mine }: typeof Bed.Type) {
	return petals ?? mine?.petals ?? [];
}

function headline<M>(h: Html.H<M>, isTold: boolean) {
	return h.h2
		.key(isTold ? "told" : "asks")
		.class(isTold && "thumps")
		.children(
			isTold ? ["You just used", h.br, "Platform.", h.small("An ", h.em("agent"), " built this page with it.")] : ["Don’t read.", h.br, "Draw."],
		);
}

// Nothing to read here: somebody draws a flower, and what the page has just done for them appears around it.
export function plot<A extends { readonly by: typeof Face.Type; readonly left: number }, R>(
	plants: (petals: typeof Petals.Type, isGuest: boolean) => Command.Unmatched<A, Cause.Cause<unknown>, R, "Effect">,
) {
	return Html.component({
		events: Events,
		message: Message,
		model: Schema.Struct({
			blooms: Schema.Boolean,
			by: Schema.NullOr(Face),
			draws: Schema.Boolean,
			petals: Schema.NullOr(Petals),
			planted: Schema.Boolean,
			saves: Schema.Boolean,
			strokes: Schema.Int,
			told: Schema.Boolean,
			waits: Schema.Boolean,
		}),
		name: "Plot",
		props: Schema.Struct({ bed: Bed, colour: Schema.Literals(COLOURS), isGuest: Schema.Boolean, isWatched: Schema.Boolean, order: Order }),
	}).make({
		init: () => ({ blooms: false, by: null, draws: false, petals: null, planted: false, saves: false, strokes: 0, told: false, waits: false }),
		subscriptions: ({ model }) => [
			model.waits
				&& !model.draws
				&& !model.saves
				&& Subscription.make("plants", model.strokes, () => Stream.tick("380 millis").pipe(Stream.drop(1), Stream.as(Message.Rested()))),
			model.planted
				&& !model.told
				&& !model.draws
				&& Subscription.make("tells", Stream.tick("3 seconds").pipe(Stream.drop(1), Stream.as(Message.Told()))),
		],
		update: {
			Planted: ($, { by, left }) => $.evolve({ by, planted: true, saves: false }).emit(Events.Planted({ left })),
			PressedAgain: ($) => $.evolve({ blooms: false, petals: [], planted: false, told: false, waits: false }),
			PressedRing: ($) =>
				$.evolve({
					petals: finished(begun(drawn($.model.petals, $.props.bed), $.props.colour, [0, -800])),
					strokes: (strokes) => strokes + 1,
					waits: true,
				}),
			Refused: ($) => $.evolve({ saves: false }),
			Rested: ($) => {
				const petals = drawn($.model.petals, $.props.bed);
				return $.evolve({ blooms: true, saves: true, waits: false }).run(
					plants(petals, $.props.isGuest).pipe(Command.match({ onFailure: () => Message.Refused(), onSuccess: Message.Planted })),
				);
			},
			Told: ($) => $.evolve({ told: true }),
			Touched: ($, { touch }) => {
				const petals = drawn($.model.petals, $.props.bed);
				if (touch.phase === "down") {
					return $.evolve({ draws: true, petals: begun(petals, $.props.colour, touch.at) });
				}
				return touch.phase === "move"
					? $.evolve({ petals: longer(petals, touch.at) })
					: $.evolve({ draws: false, petals: finished(petals), strokes: (strokes) => strokes + 1, waits: true });
			},
		},
		view: (h, { blooms, by, petals, planted, strokes, told }) => {
			const { bed, isWatched, order } = h.props;
			const { mine, newest } = bed;
			const isBack = petals === null && mine !== null;
			const [isPlanted, isTold] = [planted || isBack, told || isBack];
			const shown = drawn(petals, bed);
			return h.div.class("content", shown.length > 0 && "inked", (blooms || isBack) && "blooms", isPlanted && "planted", isTold && "over").children(
				sheetOf(h, "flower-words").children(headline(h, isTold)),
				sheetOf(h, "flower-stage").children(
					flowerStage(h, { dusts: blooms && !isTold, isWatched, me: by ?? mine?.by, newest, petals: shown, strokes }),
					h.div
						.class("touch")
						.attrs({ "aria-label": "Draw your flower", role: "button", tabindex: "0" })
						.onMount(ringPointer().pipe(Mount.map((touch) => Message.Touched({ touch }))))
						.on("keydown", ({ key }) => (key === "Enter" || key === " " ? Message.PressedRing() : undefined), { preventDefault: true }),
					isTold && Button(h, "draw again", { variant: "ghost" }).class("again").on("click", Message.PressedAgain()),
				),
				sheetOf(h, "flower-end").children(
					isTold
						&& h.div
							.class("slip", "folded")
							.children(
								h.p(h.span.class("wish").children(wished(order))),
								CopyPrompt(h, { props: { text: promptOf(order), words: "Copy for your agent" } }),
							),
				),
			);
		},
	});
}
