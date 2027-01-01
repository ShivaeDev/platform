import { Schema, Stream } from "effect";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import { Command, Component, Mount, Subscription, UiAtom } from "effect/ui";
import { Html } from "effect/ui/html";
import type { AuthSession } from "@shivaedev/client/authSession.ts";
import { send } from "@shivaedev/client/ui/send.ts";
import type { RememberedSession } from "@shivaedev/identity/client/SessionMemory.ts";
import type { Api } from "#client/Api.ts";
import { REFILLS } from "#client/bucket.ts";
import { checked } from "#client/checked.ts";
import { dock } from "#client/dock.ts";
import { PIECE_MS } from "#client/drawing.ts";
import { easel } from "#client/easel.ts";
import { here } from "#client/here.ts";
import { INK } from "#client/ink.ts";
import { joinButton } from "#client/joinButton.ts";
import { type Joining, joinCommands } from "#client/joinCommands.ts";
import { nav } from "#client/nav.ts";
import { PageMessage as Message } from "#client/PageMessage.ts";
import { ReadClock } from "#client/ReadClock.ts";
import { replay } from "#client/replay.ts";
import { Ask } from "#client/scenes/ask/Ask.ts";
import { Bugs } from "#client/scenes/bugs/Bugs.ts";
import { flowerbed } from "#client/scenes/flower/flowerbed.ts";
import { scenes } from "#client/scenes/scenes.ts";
import { goneUnder, hasUnsent, rubsToSave, sending } from "#client/sending.ts";
import { sheets } from "#client/sheet.ts";
import { shownChalk } from "#client/shownChalk.ts";
import { arrived, begun, opened, START, State, spent, wiped } from "#client/state.ts";
import { isWiper } from "#client/tools/toolbox.ts";
import { tools } from "#client/tools/tools.ts";
import { Heard, wallNow } from "#client/wallNow.ts";
import { wallOf } from "#client/wallOf.ts";
import { wiperPointer } from "#client/wiperPointer.ts";

export function page({ board, visitor }: Api, session: AuthSession<RememberedSession | null, unknown>, joining: Joining) {
	const Tools = tools(visitor);
	const Replay = replay(board);
	const Easel = easel(visitor);
	const Flowerbed = flowerbed({ board, visitor }, joining.becomeGuest);
	const { follow, join } = joinCommands(joining);
	const Here = here(board);
	function wipe(input: Parameters<typeof visitor.wipe.run>[0]) {
		return send(visitor.wipe, input).pipe(Command.match({ onFailure: () => Component.noop, onSuccess: ({ left }) => Message.TookToken({ left }) }));
	}
	const Page = Html.component({
		message: Message,
		model: State,
		name: "Page",
		props: Schema.Struct({ wall: Heard }),
		reads: {
			session: { onChange: () => Message.Checked(), provider: UiAtom.share(session.atom, { name: "Session" }) },
		},
	}).make({
		init: ($) => $.set(arrived(START, $.props.wall)).run(ReadClock.make().pipe(Command.map((at) => Message.Began({ at })))),
		onPropsChange: () => Message.Arrived(),
		subscriptions: ({ model }) => [
			model.bucket.isEmpty && Subscription.make("drop", Stream.tick(REFILLS).pipe(Stream.drop(1), Stream.as(Message.Dropped()))),
			// A tick that stops between two rubs would start again with each of them, and send every one by itself.
			((model.passes.length > 0 && isWiper(model.hand.tool)) || hasUnsent(model.passes, model.rubs))
				&& Subscription.make("wipes", Stream.tick(PIECE_MS).pipe(Stream.as(Message.SentRubs()))),
		],
		update: {
			Arrived: ($) => {
				const next = arrived($.model, $.props.wall);
				return next.newest === null || next.openedAt > 0 ? next : $.set(next).run(ReadClock.make().pipe(Command.map((at) => Message.Opened({ at }))));
			},
			Began: ($, { at }) => {
				const next = begun($.model, at);
				return next.newest === null ? next : opened(next, $.props.wall, at);
			},
			Checked: ($) => {
				const next = checked($.model, $.reads.session);
				return $.model.joined === "no" && next.joined === "yes" ? $.set(next).run(follow) : next;
			},
			Dropped: ($) => $.evolve({ bucket: (bucket) => ({ ...bucket, isEmpty: false }) }),
			Joined: ($, { isIn }) => $.evolve(isIn ? { hand: (hand) => ({ ...hand, tool: "chalk" }), joined: "yes" } : { joined: "no" }),
			LeftReplay: ($) => $.evolve({ replayed: null, replaying: false }),
			Made: ($, { marks }) => $.evolve({ made: (made) => [...made, ...marks] }),
			Opened: ($, { at }) => $.set(opened($.model, $.props.wall, at)),
			Ordered: ($, { order }) => $.evolve({ order }),
			Planted: ($, { left }) => $.set({ ...spent($.model, $.props.wall, left), joined: "yes" }),
			PressedJoin: ($) => $.evolve({ joined: "asks" }).run(join),
			PressedReplay: ($) => $.evolve({ replaying: true }),
			PressedWipe: ($, { id }) => $.run(wipe({ gone: [id], rubs: [] })),
			Replayed: ($, { shown }) => $.evolve({ replayed: shown }),
			SentRubs: ($) => {
				const { bucket, passes, rubs } = $.model;
				if (bucket.isEmpty || !hasUnsent(passes, rubs)) {
					return $.model;
				}
				const next = sending(passes, rubs);
				return $.evolve({ passes: next }).run(wipe({ gone: goneUnder(wallNow($.props.wall), passes, rubs), rubs: rubsToSave(passes, next) }));
			},
			Swiped: ($, { swipe }) => $.set(wiped($.model, $.props.wall, $.model.bucket.isEmpty ? undefined : swipe)),
			Took: ($, { hand }) => $.evolve({ hand }),
			TookToken: ($, { left }) => $.set(spent($.model, $.props.wall, left)),
		},
		view: (h, model) => {
			const { ahead, bucket, hand, joined, newest, order, passes, replaying, tookMs } = model;
			const { wall } = h.props;
			const isGuest = joined === "yes" || (joined === "unknown" && AsyncResult.getOrElse(h.reads.session, () => null) !== null);
			const draws = isGuest && !replaying;
			const tool = draws ? hand.tool : "none";
			const { arrived: saved, chalk } = shownChalk(model, wall, tool === "wiper" ? Message.PressedWipe : undefined);
			const sheet = sheets(
				h,
				chalk,
				(part) =>
					draws
					&& Easel(h, {
						key: `easel-${part}`,
						onEmit: { Made: Message.Made, TookToken: Message.TookToken },
						props: { ahead, arrived: saved, hand, isDry: bucket.isEmpty, part, passes },
					}),
			);
			const tray = Tools(h, { hand, isDry: bucket.isEmpty, onEmit: { Took: Message.Took } });
			const wiper = h.span.key("wiper").onMount(wiperPointer().pipe(Mount.map((swipe) => Message.Swiped({ swipe }))));
			const ask = Ask(h, { onEmit: { Ordered: Message.Ordered }, props: { order } });
			const flower = Flowerbed(h, {
				colour: hand.colour,
				isGuest,
				onEmit: { Planted: Message.Planted },
				order,
			});
			return h.main
				.class("page", tool !== "none" && "busy")
				.style({ "--ink": INK[hand.colour] })
				.children(
					nav(h, {
						here: Here(h),
						own: isGuest ? tray : joinButton(h, joined === "asks", Message.PressedJoin()),
						replay: { isOn: replaying, pressed: Message.PressedReplay() },
					}),
					replaying && Replay(h, { onEmit: { Ended: () => Message.LeftReplay(), Showed: Message.Replayed } }),
					h.div
						.key("wall")
						.class("wall")
						.children(scenes(h, { ask, bugs: Bugs(h, { props: { order } }), flower, sheet }), isWiper(tool) && wiper),
					h.lazy(dock, wall, newest, isGuest ? bucket : undefined, tookMs),
				);
		},
	});
	return wallOf(board, (h, wall) => Page(h, { props: { wall } }));
}
