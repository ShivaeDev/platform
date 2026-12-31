import { DateTime, Schema, Stream } from "effect";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import { Mount, Subscription, UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { live } from "@shivaedev/client/ui/live.ts";
import { sends } from "@shivaedev/client/ui/sends.ts";
import type { ContractClient } from "@shivaedev/contract/makeClient.ts";
import { chalkPointer } from "#client/chalkPointer.ts";
import { areaOf, drawing, PIECE_MS, placeOf } from "#client/drawing.ts";
import { hand } from "#client/hands.ts";
import { INK } from "#client/ink.ts";
import { answered, dried, nextSave, refused } from "#client/nextSave.ts";
import { ownHand } from "#client/ownHand.ts";
import { Pen, RESTS, touched } from "#client/pen.ts";
import { rubsOn } from "#client/rubsOn.ts";
import { slate } from "#client/slate.ts";
import { Tool } from "#client/tools.ts";
import { type Pass, Passes } from "#client/wiping.ts";
import { worn } from "#client/worn.ts";
import type { Visitor } from "#generated/modules/chalk/Visitor.ts";
import { CHALKS, PARTS } from "#modules/chalk/shapes.ts";

const Events = UiSchema.TaggedEnum({ Made: { marks: Schema.Array(Schema.Number) }, TookToken: { left: Schema.Int } });
const Message = UiSchema.TaggedEnum({
	Answered: { ids: Schema.Array(Schema.Int), left: Schema.Int },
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
			isDry: Schema.Boolean,
			part: Schema.Literals(PARTS),
			passes: Passes,
			tool: Tool,
		}),
		reads: { mine: { provider: live(visitor.mine), select: () => undefined } },
	}).make({
		init: () => RESTS,
		subscriptions: ({ model }) => [
			model.isWarm && Subscription.make(`rests-${model.made}`, Stream.tick("3 seconds").pipe(Stream.drop(1), Stream.as(Message.Rested()))),
			model.lines.some(({ finished }) => !finished) && Subscription.make("sends", Stream.tick(PIECE_MS).pipe(Stream.as(Message.Ticked()))),
		],
		update: {
			Answered: ($, { ids, left }) => {
				const pen = answered($.model, ids, $.props.arrived);
				const next = $.set(left === 0 ? dried(pen) : pen).emit(Events.TookToken({ left }));
				const marks = ids.filter((id) => !$.model.lines.some((line) => line.id === id));
				return marks.length === 0 ? next : next.emit(Events.Made({ marks }));
			},
			Closed: ($) => $.evolve({ spot: null }),
			Refused: ($) => $.set(refused($.model)),
			Rested: ($) => $.evolve({ isWarm: false }),
			Ticked: ($) => {
				if ($.props.isDry) {
					return dried($.model);
				}
				const next = nextSave($.model);
				return next === undefined ? $.model : $.evolve({ sending: next.sending }).run(draw({ lines: next.lines }));
			},
			Touched: ($, { touch }) => {
				const at = DateTime.add(touch.at, { milliseconds: $.props.ahead });
				const pen = touched($.model, $.props, { ...touch, at });
				if (touch.phase === "down" && !$.props.isDry) {
					return $.set(pen).emit(Events.Made({ marks: [at.epochMilliseconds] }));
				}
				const next = touch.phase === "up" && !$.props.isDry ? nextSave(pen) : undefined;
				return next === undefined ? pen : $.set({ ...pen, sending: next.sending }).run(draw({ lines: next.lines }));
			},
			Wrote: ($, { id, left }) =>
				$.evolve({ spot: null })
					.emit(Events.Made({ marks: [id] }))
					.emit(Events.TookToken({ left })),
		},
		view: (h, pen) => {
			const { lines, spot } = pen;
			const { arrived, isDry, passes, tool } = h.props;
			const mine = AsyncResult.getOrElse(h.reads.mine, () => undefined);
			const own = ownHand(pen, h.props);
			return h.div.class("easel").children(
				(tool === "chalk" || (isDry && tool === "wiper"))
					&& h.span.key("pointer").onMount(chalkPointer().pipe(Mount.map((touch) => Message.Touched({ touch })))),
				lines.filter(({ id, points }) => points.length > 1 && (id === null || !arrived.includes(id))).map((line) => drawn(h, line, passes)),
				mine !== undefined && own !== undefined && hand(h, { ...own, who: { ...mine, name: own.says ?? mine.name } }, true),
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
