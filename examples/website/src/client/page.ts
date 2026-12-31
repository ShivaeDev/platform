import { type Effect, Schema } from "effect";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import { Command, Component, UiAtom, UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import type { AuthSession } from "@shivaedev/client/authSession.ts";
import { live } from "@shivaedev/client/ui/live.ts";
import { sends } from "@shivaedev/client/ui/sends.ts";
import type { ContractClient } from "@shivaedev/contract/makeClient.ts";
import type { RememberedSession } from "@shivaedev/identity/client/SessionMemory.ts";
import { belt } from "#client/belt.ts";
import { codeOf } from "#client/codeOf.ts";
import { drawing, placeOf } from "#client/drawing.ts";
import { Join } from "#client/Join.ts";
import { keepsText } from "#client/keepsText.ts";
import { numbers } from "#client/numbers.ts";
import { type Pen, touched } from "#client/pen.ts";
import { ReadClock } from "#client/ReadClock.ts";
import { replay } from "#client/replay.ts";
import { sheet } from "#client/sheet.ts";
import { slate } from "#client/slate.ts";
import { Part, START, State } from "#client/state.ts";
import { Tool, tools } from "#client/tools.ts";
import type { Board } from "#generated/modules/chalk/Board.ts";
import type { Visitor } from "#generated/modules/chalk/Visitor.ts";

interface Api {
	readonly board: ContractClient<typeof Board>;
	readonly visitor: ContractClient<typeof Visitor>;
}

const Message = UiSchema.TaggedEnum({
	Arrived: {},
	Joined: {},
	LeftReplay: {},
	Opened: { at: Schema.Number },
	PressedAway: {},
	PressedJoin: {},
	PressedPart: { part: Part },
	PressedReplay: {},
	PressedWipe: { id: Schema.Int },
	PutUp: { at: Schema.NullOr(Schema.Number), id: Schema.Int },
	SeenByAll: { at: Schema.Number },
	Took: { tool: Tool },
	Touched: { part: Part, touch: Schema.Any },
});
export function page({ board, visitor }: Api, session: AuthSession<RememberedSession | null, unknown>, becomeGuest: Effect.Effect<unknown, unknown>) {
	const Tools = tools(visitor);
	const Replay = replay(board);
	const Slate = slate(visitor);
	const Code = codeOf(board);
	const wipe = sends(visitor.wipe);
	return Html.component({
		message: Message,
		model: State,
		name: "Page",
		reads: {
			here: { provider: live(board.here), select: () => undefined },
			session: UiAtom.share(session.atom, { name: "Session" }),
			shown: { onChange: () => Message.Arrived(), provider: live(board.shown), select: () => undefined },
		},
	})
		.make({
			init: ($) => $.set(START).run(ReadClock.make().pipe(Command.map((at) => Message.Opened({ at })))),
			update: {
				Arrived: ($) => {
					const notes = AsyncResult.getOrElse($.reads.shown, () => undefined);
					if (notes === undefined) {
						return $.model;
					}
					const next = $.evolve({ newest: (newest) => newest ?? Math.max(0, ...notes.map(({ id }) => id)) });
					const isUp = notes.some(({ id, stage }) => id === $.model.sent?.id && stage === "live");
					return isUp ? next.run(ReadClock.make().pipe(Command.map((at) => Message.SeenByAll({ at })))) : next;
				},
				Joined: ($) => $.evolve({ joining: false }),
				LeftReplay: ($) => $.evolve({ replaying: false }),
				Opened: ($, { at }) => $.evolve({ openedAt: at }),
				PressedAway: ($) => $.evolve({ pen: null }),
				PressedJoin: ($) => $.evolve({ joining: true }).run(Join.make().pipe(Command.map(() => Message.Joined()))),
				PressedPart: ($, { part }) => $.evolve({ flipped: $.model.flipped === part ? null : part, pen: null }),
				PressedReplay: ($) => $.evolve({ flipped: null, pen: null, replaying: true }),
				PressedWipe: ($, { id }) => $.run(wipe({ id })),
				PutUp: ($, sent) => $.evolve({ pen: null, sent }),
				SeenByAll: ($, { at }) => {
					const { sent, tookMs } = $.model;
					return $.evolve({ sent: null, tookMs: typeof sent?.at === "number" ? at - sent.at : tookMs });
				},
				Took: ($, { tool }) => $.evolve({ pen: null, tool }),
				Touched: ($, { part, touch }) => $.evolve({ pen: touched($.model.pen, part, touch) }),
			},
			view: (h, { flipped, joining, newest, openedAt, pen, replaying, tookMs, tool: chosen }) => {
				const notes = AsyncResult.getOrElse(h.reads.shown, () => []);
				const here = AsyncResult.getOrElse(h.reads.here, () => undefined);
				const isGuest = AsyncResult.getOrElse(h.reads.session, () => null) !== null;
				const tool = isGuest ? chosen : "none";
				const join = h.button.class("join").attr("type", "button").disabled(joining).on("click", Message.PressedJoin()).children("Give me chalk");
				function penOver({ down, part, strokes, x, y }: typeof Pen.Type) {
					const writes = strokes.length === 0;
					const onEmit = { Closed: () => Message.PressedAway(), PutUp: Message.PutUp };
					return h.div
						.class("pen", writes && "writes")
						.style({ left: `${x / 10}%`, top: `${y / 10}%` })
						.children(
							!writes && h.div.style(placeOf(strokes)).children(drawing(h, strokes)),
							!down && Slate(h, { key: `${x} ${y} ${writes}`, onEmit, props: { part, strokes, x, y } }),
						);
				}
				const pages = sheet(h, {
					code: (part) => Code(h, { props: { part } }),
					flipped,
					flips: (part) => Message.PressedPart({ part }),
					isFresh: ({ id }) => newest !== null && id > newest,
					notes,
					over: (part) => pen?.part === part && penOver(pen),
					sleepers: here?.creatures ?? [],
					touches: tool === "chalk" ? (part, touch) => Message.Touched({ part, touch }) : undefined,
					wipes: tool === "wiper" ? (id) => Message.PressedWipe({ id }) : undefined,
				});
				const wall = tool === "none" ? h.div.key("reads") : h.div.key("writes").onMount(keepsText());
				return h.main
					.class("page", tool)
					.children(
						h.nav(
							h.b("Platform"),
							h.a.class("link").attr("href", "https://github.com/ShivaeDev/platform").children("GitHub"),
							h.button.class("link").attr("type", "button").on("click", Message.PressedReplay()).disabled(replaying).children("Replay the day"),
							isGuest ? Tools(h, { onEmit: { Took: Message.Took }, props: { tool } }) : join,
						),
						replaying ? Replay(h, { onEmit: { Ended: () => Message.LeftReplay() } }) : wall.class("board").children(pages),
						h.footer.class("dock").children(belt(h, notes, openedAt), here !== undefined && numbers(h, here, tookMs)),
					);
			},
		})
		.pipe(Component.provide(Join.for(session, becomeGuest)));
}
