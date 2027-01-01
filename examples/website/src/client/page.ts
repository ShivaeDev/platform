import { Schema, Stream } from "effect";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import { Command, Component, Subscription, UiAtom } from "effect/ui";
import { Html, HtmlCommand } from "effect/ui/html";
import type { AuthSession } from "@shivaedev/client/authSession.ts";
import { send } from "@shivaedev/client/ui/send.ts";
import type { RememberedSession } from "@shivaedev/identity/client/SessionMemory.ts";
import type { Api } from "#client/Api.ts";
import { REFILLS } from "#client/bucket.ts";
import { checked } from "#client/checked.ts";
import { Secret } from "#client/depths.ts";
import { PIECE_MS } from "#client/drawing.ts";
import { follows, type Joining } from "#client/follows.ts";
import { IsIn } from "#client/IsIn.ts";
import { PageMessage as Message } from "#client/PageMessage.ts";
import { ReadClock } from "#client/ReadClock.ts";
import { goneUnder, hasUnsent, rubsToSave, sending } from "#client/sending.ts";
import { arrived, begun, opened, START, State, spent, wiped } from "#client/state.ts";
import { isWiper } from "#client/tools/toolbox.ts";
import { Heard, wallNow } from "#client/wallNow.ts";
import { wallOf } from "#client/wallOf.ts";
import { whole } from "#client/whole.ts";

const GROUND_OPENS = "4600 millis";
const goesDown = HtmlCommand.scrollIntoView(Secret, () => Component.noop, { behavior: "smooth", block: "start" });

export function page({ board, visitor }: Api, session: AuthSession<RememberedSession | null, unknown>, joining: Joining) {
	const draws = whole({ board, visitor }, joining);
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
			model.secret === "planted" && Subscription.make("opens", Stream.tick(GROUND_OPENS).pipe(Stream.drop(1), Stream.as(Message.OpenedGround()))),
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
				if (next.joined !== "yes" || $.model.joined === "yes") {
					return next;
				}
				const isIn = $.set(next).run(IsIn.set(true));
				return $.model.joined === "no" ? isIn.run(follows(joining)) : isIn;
			},
			Dropped: ($) => $.evolve({ bucket: (bucket) => ({ ...bucket, isEmpty: false }) }),
			LeftReplay: ($) => $.evolve({ replayed: null, replaying: false }),
			Looked: ($, { isSeen }) => (isSeen ? $.evolve({ secret: "known" }) : $.model),
			Made: ($, { marks }) => $.evolve({ made: (made) => [...made, ...marks] }),
			Opened: ($, { at }) => $.set(opened($.model, $.props.wall, at)),
			OpenedGround: ($) => $.evolve({ secret: (now) => (now === "planted" ? "open" : now) }),
			Ordered: ($, { order }) => $.evolve({ order }),
			Planted: ($, { left }) => {
				const { secret: now } = $.model;
				return $.set({ ...spent($.model, $.props.wall, left), joined: "yes", secret: now === "hidden" ? "planted" : now }).run(IsIn.set(true));
			},
			PressedDown: ($) => $.run(goesDown),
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
			TookChalk: ($) => $.evolve({ hand: (hand) => ({ ...hand, last: "chalk", strength: 2, tool: "chalk" }) }),
			TookToken: ($, { left }) => $.set(spent($.model, $.props.wall, left)),
		},
		view: (h, model) => {
			const isGuest = model.joined === "yes" || (model.joined === "unknown" && AsyncResult.getOrElse(h.reads.session, () => null) !== null);
			return draws(h, model, h.props.wall, isGuest);
		},
	});
	return wallOf(board, (h, wall) => Page(h, { props: { wall } }));
}
