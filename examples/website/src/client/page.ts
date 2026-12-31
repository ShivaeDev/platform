import { Duration, type Effect, Stream } from "effect";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import { Command, Mount, Subscription, UiAtom } from "effect/ui";
import { Html } from "effect/ui/html";
import type { AuthSession } from "@shivaedev/client/authSession.ts";
import { live } from "@shivaedev/client/ui/live.ts";
import { sends } from "@shivaedev/client/ui/sends.ts";
import type { ContractClient } from "@shivaedev/contract/makeClient.ts";
import type { RememberedSession } from "@shivaedev/identity/client/SessionMemory.ts";
import { codeOf } from "#client/codeOf.ts";
import { dock } from "#client/dock.ts";
import { PIECE_MS } from "#client/drawing.ts";
import { easel } from "#client/easel.ts";
import { INK } from "#client/ink.ts";
import { isTheirs } from "#client/isTheirs.ts";
import { joinCommand } from "#client/joinCommand.ts";
import { PageMessage as Message } from "#client/PageMessage.ts";
import { ReadClock } from "#client/ReadClock.ts";
import { replay } from "#client/replay.ts";
import { goneUnder, hasUnsent, rubsToSave, sending } from "#client/sending.ts";
import { sheet } from "#client/sheet.ts";
import { arrived, opened, START, State, spent, wiped } from "#client/state.ts";
import { tools } from "#client/tools.ts";
import { isOwn, ownLines, wallNow } from "#client/wallNow.ts";
import { wallOf } from "#client/wallOf.ts";
import { wiperPointer } from "#client/wiperPointer.ts";
import type { Board } from "#generated/modules/chalk/Board.ts";
import type { Visitor } from "#generated/modules/chalk/Visitor.ts";
import { BUCKET_SLICES, BUCKET_SLICES_PER_SECOND } from "#modules/chalk/bucket.ts";
import type { PARTS } from "#modules/chalk/shapes.ts";

const REFILLS = Duration.seconds(BUCKET_SLICES / BUCKET_SLICES_PER_SECOND);

interface Api {
	readonly board: ContractClient<typeof Board>;
	readonly visitor: ContractClient<typeof Visitor>;
}

export function page({ board, visitor }: Api, session: AuthSession<RememberedSession | null, unknown>, becomeGuest: Effect.Effect<unknown, unknown>) {
	const Tools = tools(visitor);
	const Replay = replay(board);
	const Easel = easel(visitor);
	const Code = codeOf(board);
	const join = joinCommand(session, becomeGuest);
	const wipe = sends(visitor.wipe, { onSuccess: ({ left }) => Message.TookToken({ left }) });
	return Html.component({
		message: Message,
		model: State,
		name: "Page",
		reads: {
			here: { provider: live(board.here), select: () => undefined },
			session: UiAtom.share(session.atom, { name: "Session" }),
			wall: { onChange: () => Message.Arrived(), provider: wallOf(board) },
		},
	}).make({
		init: () => START,
		subscriptions: ({ model }) => [
			model.bucket.isEmpty && Subscription.make("drop", Stream.tick(REFILLS).pipe(Stream.drop(1), Stream.as(Message.Dropped()))),
			// A tick that stops between two rubs would start again with each of them, and send every one by itself.
			((model.passes.length > 0 && model.tool === "wiper") || hasUnsent(model.passes, model.rubs))
				&& Subscription.make("wipes", Stream.tick(PIECE_MS).pipe(Stream.as(Message.SentRubs()))),
		],
		update: {
			Arrived: ($) => {
				const next = arrived($.model, $.reads.wall);
				return next.newest === null || next.openedAt > 0 ? next : $.set(next).run(ReadClock.make().pipe(Command.map((at) => Message.Opened({ at }))));
			},
			Coloured: ($, { colour }) => $.evolve({ colour }),
			Dropped: ($) => $.evolve({ bucket: (bucket) => ({ ...bucket, isEmpty: false }) }),
			Joined: ($) => $.evolve({ joining: false }),
			LeftReplay: ($) => $.evolve({ replaying: false }),
			Made: ($, { marks }) => $.evolve({ made: (made) => [...made, ...marks] }),
			Opened: ($, { at }) => $.set(opened($.model, $.reads.wall, at)),
			PressedJoin: ($) => $.evolve({ joining: true }).run(join(undefined)),
			PressedPart: ($, { part }) => $.evolve({ flipped: $.model.flipped === part ? null : part }),
			PressedReplay: ($) => $.evolve({ flipped: null, replaying: true }),
			PressedWipe: ($, { id }) => $.run(wipe({ gone: [id], rubs: [] })),
			SentRubs: ($) => {
				const { bucket, passes, rubs } = $.model;
				if (bucket.isEmpty || !hasUnsent(passes, rubs)) {
					return $.model;
				}
				const next = sending(passes, rubs);
				return $.evolve({ passes: next }).run(wipe({ gone: goneUnder(wallNow($.reads.wall), passes, rubs), rubs: rubsToSave(passes, next) }));
			},
			Swiped: ($, { swipe }) => $.set(wiped($.model, $.reads.wall, $.model.bucket.isEmpty ? undefined : swipe)),
			Took: ($, { tool }) => $.evolve({ tool }),
			TookToken: ($, { left }) => $.set(spent($.model, $.reads.wall, left)),
		},
		view: (h, { ahead, bucket, colour, flipped, joining, made, newest, openedAt, passes, replaying, rubs, tookMs, tool: chosen }) => {
			const now = h.reads.wall;
			const notes = wallNow(now);
			const here = AsyncResult.getOrElse(h.reads.here, () => undefined);
			const isGuest = AsyncResult.getOrElse(h.reads.session, () => null) !== null;
			const tool = isGuest ? chosen : "none";
			const joins = h.button
				.class("join")
				.attr("type", "button")
				.disabled(joining)
				.on("click", Message.PressedJoin())
				.children(joining ? "One moment…" : "Give me chalk");
			const { arrived: saved, others } = ownLines(notes, made);
			function isNew({ id }: (typeof notes)[number]) {
				return newest !== null && id > newest;
			}
			function easelOver(part: (typeof PARTS)[number]) {
				return (
					isGuest
					&& Easel(h, {
						key: "easel",
						onEmit: { Made: Message.Made, TookToken: Message.TookToken },
						props: { ahead, arrived: saved, colour, isDry: bucket.isEmpty, part, passes, tool },
					})
				);
			}
			const pages = sheet(h, {
				awake: notes.filter(isNew),
				code: (part) => Code(h, { props: { part } }),
				flipped,
				flips: (part) => Message.PressedPart({ part }),
				isFresh: (note) => isNew(note) && !isOwn(made)(note),
				newRubs: now.rubs.filter((rub) => rub.rubbedAt.epochMilliseconds > openedAt && isTheirs(openedAt)(rub)),
				notes: others,
				openedAt,
				over: easelOver,
				rubs,
				sleepers: here?.creatures ?? [],
				wipes: tool === "wiper" ? Message.PressedWipe : undefined,
			});
			const wiper = h.span.key("wiper").onMount(wiperPointer().pipe(Mount.map((swipe) => Message.Swiped({ swipe }))));
			const wall = h.div.key("wall").class("wall");
			return h.main
				.class("page", tool)
				.style({ "--ink": INK[colour] })
				.children(
					h.nav(
						h.b("Platform"),
						h.a.class("link").attr("href", "https://github.com/ShivaeDev/platform").children("GitHub"),
						h.button.class("link").attr("type", "button").on("click", Message.PressedReplay()).disabled(replaying).children("Replay the day"),
						isGuest ? Tools(h, { onEmit: { Coloured: Message.Coloured, Took: Message.Took }, props: { colour, tool } }) : joins,
					),
					replaying
						? Replay(h, { onEmit: { Ended: () => Message.LeftReplay() } })
						: wall.children(h.div.class("board").children(pages), tool === "wiper" && wiper),
					dock(h, { isNew, notes, now, openedAt, own: isGuest ? bucket : undefined, tookMs, windows: here?.windows }),
				);
		},
	});
}
