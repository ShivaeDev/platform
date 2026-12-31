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
import { easel } from "#client/easel.ts";
import { INK } from "#client/ink.ts";
import { Join } from "#client/Join.ts";
import { numbers } from "#client/numbers.ts";
import { ReadClock } from "#client/ReadClock.ts";
import { replay } from "#client/replay.ts";
import { rubbedBy } from "#client/rubbedBy.ts";
import { sheet } from "#client/sheet.ts";
import { arrived, Part, START, State, wipes } from "#client/state.ts";
import { Tool, tools } from "#client/tools.ts";
import { heard, wallNow } from "#client/wallNow.ts";
import { wiperPointer } from "#client/wiperPointer.ts";
import type { Board } from "#generated/modules/chalk/Board.ts";
import type { Visitor } from "#generated/modules/chalk/Visitor.ts";
import { allOf } from "#modules/chalk/marks.ts";
import { CHALKS, Rub } from "#modules/chalk/shapes.ts";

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
	Rubbed: { rubs: Schema.Array(Rub) },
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
				model.unsent.length > 0 && Subscription.make("wipes", Stream.tick("300 millis").pipe(Stream.as(Message.SentRubs()))),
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
				Rubbed: ($, { rubs }) => $.set(wipes($.model, rubs)),
				SentRubs: ($) => $.evolve({ unsent: [] }).run(wipe({ rubs: $.model.unsent })),
				Swiped: ($, { swipe }) => {
					const rubs = rubbedBy(wallNow(heard($.reads), $.model.rubbed), swipe);
					return rubs.length === 0 ? $.model : $.set(wipes($.model, rubs));
				},
				Took: ($, { tool }) => $.evolve({ tool }),
			},
			view: (h, { colour, flipped, joining, made, newest, openedAt, replaying, rubbed, tookMs, tool: chosen }) => {
				const now = heard(h.reads);
				const notes = wallNow(now, rubbed);
				const here = AsyncResult.getOrElse(h.reads.here, () => undefined);
				const isGuest = AsyncResult.getOrElse(h.reads.session, () => null) !== null;
				const tool = isGuest ? chosen : "none";
				const join = h.button.class("join").attr("type", "button").disabled(joining).on("click", Message.PressedJoin()).children("Give me chalk");
				const known = notes.filter(({ id, strokes }) => strokes !== null && made.includes(id)).map(({ id }) => id);
				function isNew({ id }: (typeof notes)[number]) {
					return newest !== null && id > newest;
				}
				function easelOver(part: typeof Part.Type) {
					return (
						isGuest && Easel(h, { key: "easel", onEmit: { Made: Message.Made }, props: { arrived: known, colour, isOpen: tool === "chalk", part } })
					);
				}
				const pages = sheet(h, {
					code: (part) => Code(h, { props: { part } }),
					flipped,
					flips: (part) => Message.PressedPart({ part }),
					isFresh: (note) => isNew(note) && !made.includes(note.id),
					isWiped: ({ id, wipedAt }) => (wipedAt?.epochMilliseconds ?? 0) > openedAt && rubbed.every((rub) => rub.id !== id),
					notes,
					over: easelOver,
					sleepers: here?.creatures ?? [],
					wipes: tool === "wiper" ? (note) => Message.Rubbed({ rubs: [{ gone: allOf(note), id: note.id }] }) : undefined,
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
