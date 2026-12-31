import { DateTime, Schema, Stream } from "effect";
import { Mount, Subscription, UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { sends } from "@shivaedev/client/ui/sends.ts";
import type { ContractClient } from "@shivaedev/contract/makeClient.ts";
import { chalkPointer } from "#client/chalkPointer.ts";
import { areaOf, drawing, PIECE_MS, placeOf } from "#client/drawing.ts";
import { INK } from "#client/ink.ts";
import { answered, nextPiece, Pen, RESTS, refused, touched } from "#client/pen.ts";
import { rubsOn } from "#client/rubsOn.ts";
import { slate } from "#client/slate.ts";
import { type Pass, Passes } from "#client/wiping.ts";
import { worn } from "#client/worn.ts";
import type { Visitor } from "#generated/modules/chalk/Visitor.ts";
import { CHALKS, PARTS } from "#modules/chalk/shapes.ts";

const Events = UiSchema.TaggedEnum({ Made: { id: Schema.Int }, TookToken: { left: Schema.Int } });
const Message = UiSchema.TaggedEnum({
	Answered: { id: Schema.Int, left: Schema.Int },
	Closed: {},
	Refused: {},
	Rested: {},
	Ticked: {},
	Touched: { touch: Schema.Any },
	Wrote: { id: Schema.Int, left: Schema.Int },
});

function drawn<M>(h: Html.H<M>, { beganAt, colour, key, part, points, x, y }: (typeof Pen.Type)["lines"][number], passes: readonly Pass[]) {
	const strokes = [points];
	const line = { createdAt: beganAt, id: key, part, strokes, text: null, x, y };
	const rubs = rubsOn([line], passes).get(key) ?? [];
	return h.div
		.key(`${key}`)
		.class("note")
		.style({ "--ink": INK[colour], "--x": `${x / 10}%`, "--y": `${y / 10}%` })
		.children(
			h.div
				.class("marks")
				.style(placeOf(strokes))
				.children(drawing(h, strokes, worn(h, { ...line, id: `${part}-${key}` }, { box: areaOf(strokes), openedAt: 0, rubs }))),
		);
}

// What this window draws next to one part of the page. It shows a line at once and sends the new points of it while the chalk moves.
export function easel(visitor: ContractClient<typeof Visitor>) {
	const Slate = slate(visitor);
	const draw = sends(visitor.draw, { onFailure: () => Message.Refused(), onSuccess: (saved) => Message.Answered(saved) });
	return Html.component({
		events: Events,
		message: Message,
		model: Pen,
		name: "Easel",
		props: Schema.Struct({
			ahead: Schema.Number,
			arrived: Schema.Array(Schema.Int),
			colour: Schema.Literals(CHALKS),
			isOpen: Schema.Boolean,
			part: Schema.Literals(PARTS),
			passes: Passes,
			waits: Schema.Boolean,
		}),
	}).make({
		init: () => RESTS,
		subscriptions: ({ model }) => [
			model.isWarm && Subscription.make(`rests-${model.made}`, Stream.tick("3 seconds").pipe(Stream.as(Message.Rested()))),
			model.lines.some(({ finished }) => !finished) && Subscription.make("sends", Stream.tick(PIECE_MS).pipe(Stream.as(Message.Ticked()))),
		],
		update: {
			Answered: ($, { id, left }) => {
				const next = $.set(answered($.model, id, $.props.arrived)).emit(Events.TookToken({ left }));
				return $.model.lines.some((line) => line.id === id) ? next : next.emit(Events.Made({ id }));
			},
			Closed: ($) => $.evolve({ spot: null }),
			Refused: ($) => $.set(refused($.model)),
			Rested: ($) => $.evolve({ isWarm: false }),
			Ticked: ($) => {
				const next = $.props.waits ? undefined : nextPiece($.model);
				return next === undefined ? $.model : $.evolve({ sending: next.sending }).run(draw(next.piece));
			},
			Touched: ($, { touch }) => {
				const pen = touched($.model, $.props, { ...touch, at: DateTime.add(touch.at, { milliseconds: $.props.ahead }) });
				const next = touch.phase === "up" && !$.props.waits ? nextPiece(pen) : undefined;
				return next === undefined ? pen : $.set({ ...pen, sending: next.sending }).run(draw(next.piece));
			},
			Wrote: ($, { id, left }) => $.evolve({ spot: null }).emit(Events.Made({ id })).emit(Events.TookToken({ left })),
		},
		view: (h, { isWarm, lines, spot }) => {
			const { arrived, isOpen, passes } = h.props;
			return h.div.class("easel", isWarm && "busy").children(
				isOpen && h.span.key("pointer").onMount(chalkPointer().pipe(Mount.map((touch) => Message.Touched({ touch })))),
				lines.filter(({ id, points }) => points.length > 1 && (id === null || !arrived.includes(id))).map((line) => drawn(h, line, passes)),
				spot !== null
					&& Slate(h, {
						key: `${spot.x} ${spot.y}`,
						onEmit: { Closed: () => Message.Closed(), Wrote: ({ id, left }) => Message.Wrote({ id, left }) },
						props: spot,
					}),
			);
		},
	});
}
