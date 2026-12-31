import { type Effect, Schema, Stream } from "effect";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import { Command, Component, Mount, Subscription, UiAtom, UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import type { AuthSession } from "@shivaedev/client/authSession.ts";
import { live } from "@shivaedev/client/ui/live.ts";
import { sends } from "@shivaedev/client/ui/sends.ts";
import type { ContractClient } from "@shivaedev/contract/makeClient.ts";
import type { RememberedSession } from "@shivaedev/identity/client/SessionMemory.ts";
import { belt } from "#client/belt.ts";
import { codeOf } from "#client/codeOf.ts";
import { PIECE_MS } from "#client/drawing.ts";
import { easel } from "#client/easel.ts";
import { INK } from "#client/ink.ts";
import { Join } from "#client/Join.ts";
import { numbers } from "#client/numbers.ts";
import { ReadClock } from "#client/ReadClock.ts";
import { replay } from "#client/replay.ts";
import { sheet } from "#client/sheet.ts";
import { arrived, Part, START, State } from "#client/state.ts";
import { Tool, tools } from "#client/tools.ts";
import { heard, ownLines, wallNow } from "#client/wallNow.ts";
import { wiperPointer } from "#client/wiperPointer.ts";
import { hasUnsent, swiped, unsent } from "#client/wiping.ts";
import type { Board } from "#generated/modules/chalk/Board.ts";
import type { Visitor } from "#generated/modules/chalk/Visitor.ts";
import { CHALKS, type PARTS } from "#modules/chalk/shapes.ts";

interface Api {
	readonly board: ContractClient<typeof Board>;
	readonly visitor: ContractClient<typeof Visitor>;
}

const BRIGHT = CHALKS.filter((colour) => colour !== "white");
const Message = UiSchema.TaggedEnum({
	Arrived: {},
	Coloured: { colour: Schema.Literals(CHALKS) },
	Joined: {},
	LeftReplay: {},
	Made: { id: Schema.Int },
	Opened: { at: Schema.Number },
	PressedJoin: {},
	PressedPart: { part: Part },
	PressedReplay: {},
	PressedWipe: { id: Schema.Int },
	SentRubs: {},
	Swiped: { swipe: Schema.Any },
	Took: { tool: Tool },
});

export function page({ board, visitor }: Api, session: AuthSession<RememberedSession | null, unknown>, becomeGuest: Effect.Effect<unknown, unknown>) {
	const Tools = tools(visitor);
	const Replay = replay(board);
	const Easel = easel(visitor);
	const Code = codeOf(board);
	const wipe = sends(visitor.wipe);
	return Html.component({
		message: Message,
		model: State,
		name: "Page",
		reads: {
			growing: { onChange: () => Message.Arrived(), provider: live(board.growing), select: () => undefined },
			here: { provider: live(board.here), select: () => undefined },
			session: UiAtom.share(session.atom, { name: "Session" }),
			shown: { onChange: () => Message.Arrived(), provider: live(board.shown), select: () => undefined },
		},
	})
		.make({
			init: ($) => $.set(START).run(ReadClock.make().pipe(Command.map((at) => Message.Opened({ at })))),
			subscriptions: ({ model }) => [
				// A tick that stops between two rubs would start again with each of them, and send every one by itself.
				((model.passes.length > 0 && model.tool === "wiper") || hasUnsent(model.passes))
					&& Subscription.make("wipes", Stream.tick(PIECE_MS).pipe(Stream.as(Message.SentRubs()))),
			],
			update: {
				Arrived: ($) => $.set(arrived($.model, heard($.reads))),
				Coloured: ($, { colour }) => $.evolve({ colour }),
				Joined: ($) => $.evolve({ joining: false }),
				LeftReplay: ($) => $.evolve({ replaying: false }),
				Made: ($, { id }) => $.evolve({ made: (made) => [...made, id] }),
				Opened: ($, { at }) => $.evolve({ colour: BRIGHT[at % BRIGHT.length] ?? "yellow", openedAt: at }),
				PressedJoin: ($) => $.evolve({ joining: true }).run(Join.make().pipe(Command.map(() => Message.Joined()))),
				PressedPart: ($, { part }) => $.evolve({ flipped: $.model.flipped === part ? null : part }),
				PressedReplay: ($) => $.evolve({ flipped: null, replaying: true }),
				PressedWipe: ($, { id }) => $.run(wipe({ rubs: [{ gone: true, id, key: "all", points: [], size: 0 }] })),
				SentRubs: ($) => {
					const { passes } = $.model;
					if (!hasUnsent(passes)) {
						return $.model;
					}
					const rubs = unsent(passes, wallNow(heard($.reads), passes));
					return $.evolve({ passes: passes.map((pass) => ({ ...pass, sent: pass.points.length })) }).run(wipe({ rubs }));
				},
				Swiped: ($, { swipe }) => {
					const { openedAt, passes } = $.model;
					return $.evolve({ passes: swiped(passes, wallNow(heard($.reads), passes), swipe, `${openedAt}`) });
				},
				Took: ($, { tool }) => $.evolve({ tool }),
			},
			view: (h, { colour, flipped, joining, made, newest, openedAt, passes, replaying, tookMs, tool: chosen }) => {
				const now = heard(h.reads);
				const notes = wallNow(now, passes);
				const here = AsyncResult.getOrElse(h.reads.here, () => undefined);
				const isGuest = AsyncResult.getOrElse(h.reads.session, () => null) !== null;
				const tool = isGuest ? chosen : "none";
				const join = h.button.class("join").attr("type", "button").disabled(joining).on("click", Message.PressedJoin()).children("Give me chalk");
				const { arrived: saved, others } = ownLines(notes, made);
				function isNew({ id }: (typeof notes)[number]) {
					return newest !== null && id > newest;
				}
				function easelOver(part: (typeof PARTS)[number]) {
					return (
						isGuest && Easel(h, { key: "easel", onEmit: { Made: Message.Made }, props: { arrived: saved, colour, isOpen: tool === "chalk", part } })
					);
				}
				const pages = sheet(h, {
					code: (part) => Code(h, { props: { part } }),
					flipped,
					flips: (part) => Message.PressedPart({ part }),
					isFresh: (note) => isNew(note) && !made.includes(note.id),
					isWiped: ({ rubs, wipedAt }) => (wipedAt?.epochMilliseconds ?? 0) > openedAt && rubs.at(-1)?.key.startsWith(`${openedAt}`) === false,
					notes: others,
					over: easelOver,
					sleepers: here?.creatures ?? [],
					wipes: tool === "wiper" ? ({ id }) => Message.PressedWipe({ id }) : undefined,
				});
				const wiper = h.span.key("wiper").onMount(wiperPointer().pipe(Mount.map((swipe) => Message.Swiped({ swipe }))));
				const wall = h.div.key("wall").class("wall");
				const statements = Math.max(now.shown?.statements ?? 0, now.growing?.statements ?? 0);
				return h.main
					.class("page", tool)
					.style({ "--ink": INK[colour] })
					.children(
						h.nav(
							h.b("Platform"),
							h.a.class("link").attr("href", "https://github.com/ShivaeDev/platform").children("GitHub"),
							h.button.class("link").attr("type", "button").on("click", Message.PressedReplay()).disabled(replaying).children("Replay the day"),
							isGuest ? Tools(h, { onEmit: { Coloured: Message.Coloured, Took: Message.Took }, props: { colour, tool } }) : join,
						),
						replaying
							? Replay(h, { onEmit: { Ended: () => Message.LeftReplay() } })
							: wall.children(h.div.class("board").children(pages), tool === "wiper" && wiper),
						h.footer
							.class("dock")
							.children(belt(h, { isNew, notes, openedAt }), here !== undefined && numbers(h, { statements, tookMs, windows: here.windows })),
					);
			},
		})
		.pipe(Component.provide(Join.for(session, becomeGuest)));
}
