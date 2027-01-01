import { Schema, Stream } from "effect";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import { Command, Component, Subscription, UiAtom } from "effect/ui";
import { Html, HtmlCommand } from "effect/ui/html";
import type { AuthSession } from "@shivaedev/client/authSession.ts";
import { send } from "@shivaedev/client/ui/send.ts";
import type { RememberedSession } from "@shivaedev/identity/client/SessionMemory.ts";
import type { Api } from "#client/Api.ts";
import { applySession } from "#client/applySession.ts";
import { BoardData, notesWithSavedPieces } from "#client/BoardData.ts";
import { IsGuest } from "#client/IsGuest.ts";
import { PIECE_DURATION_MS } from "#client/lineAnimation.ts";
import { messageAfter } from "#client/messageAfter.ts";
import { PageMessage as Message } from "#client/PageMessage.ts";
import { pageView } from "#client/pageView.ts";
import { fullyWipedNoteIds, hasUnsavedPaths, markPathsAsSent, pathsToSave } from "#client/pathsToSave.ts";
import { ReadClock } from "#client/ReadClock.ts";
import { type GuestConnection, reconnectAsGuest } from "#client/reconnectAsGuest.ts";
import { SecretSection } from "#client/secret/sections.ts";
import {
	applyBoardData,
	applySavesLeft,
	applyWiperTouch,
	becomeGuest,
	INITIAL_STATE,
	needsServerClock,
	pickRandomColour,
	State,
	syncServerClock,
} from "#client/state.ts";
import { TIME_UNTIL_SAVING_IS_POSSIBLE } from "#client/tokenBucket.ts";
import { isWipingTool } from "#client/tools/toolbox.ts";
import { withBoardData } from "#client/withBoardData.ts";

const SECRET_OPENING_DELAY = "4600 millis";
const WIPER_SAVE_INTERVAL_MS = PIECE_DURATION_MS;
const scrollToSecret = HtmlCommand.scrollIntoView(SecretSection, () => Component.noop, { behavior: "smooth", block: "start" });

function readClock(toMessage: (time: { readonly browserTime: number }) => typeof Message.Type) {
	return ReadClock.make().pipe(Command.map((browserTime) => toMessage({ browserTime })));
}

// The home page as one Effect UI component: `update` says how each message changes the state, and `pageView` draws the state. Around it,
// `withBoardData` keeps everybody's notes, their texts and lines in chalk, up to date. A visitor is a stranger until they draw the flower, in this
// window or another. That makes them a guest with a session, whom the server lets draw. A few seconds later, when the flower scene has shown that the
// flower is saved, the secret opens, the live part below it. Everything a guest saves counts against their rate limit. What they wipe is saved as often as a line is, every half second, and other browsers take that long to animate each new part of it.
export function page({ board, visitor }: Api, session: AuthSession<RememberedSession | null, unknown>, guestConnection: GuestConnection) {
	const view = pageView({ board, visitor }, guestConnection);
	function wipe(input: Parameters<typeof visitor.wipe.run>[0]) {
		return send(visitor.wipe, input).pipe(
			Command.match({ onFailure: () => Component.noop, onSuccess: ({ savesLeft }) => Message.SavesLeftChanged({ savesLeft }) }),
		);
	}
	const Page = Html.component({
		message: Message,
		model: State,
		name: "Page",
		props: Schema.Struct({ boardData: BoardData }),
		reads: {
			session: { onChange: () => Message.SessionChanged(), provider: UiAtom.share(session.atom, { name: "Session" }) },
		},
	}).make({
		init: ($) => $.set(applyBoardData(INITIAL_STATE, $.props.boardData)).run(readClock(Message.PageOpened)),
		onPropsChange: () => Message.BoardDataChanged(),
		subscriptions: ({ model }) => [
			model.secretStage === "opening" && Subscription.make("secret-opening", messageAfter(SECRET_OPENING_DELAY, Message.SecretOpened())),
			model.rateLimit.isUsedUp && Subscription.make("token-refill", messageAfter(TIME_UNTIL_SAVING_IS_POSSIBLE, Message.SavingPossibleAgain())),
			// This runs for as long as a wiping tool is in use. It ticks at once when it starts, so if it stopped between two paths, each would be saved by
			// itself.
			((model.ownWiperPaths.length > 0 && isWipingTool(model.hand.tool)) || hasUnsavedPaths(model.ownWiperPaths, model.wiperPathsByNote))
				&& Subscription.make("wiper-saves", Stream.tick(WIPER_SAVE_INTERVAL_MS).pipe(Stream.as(Message.WiperPathsSaveDue()))),
		],
		update: {
			AppOrdered: ($, { order }) => $.evolve({ order }),
			BoardDataChanged: ($) => {
				const updated = applyBoardData($.model, $.props.boardData);
				return needsServerClock(updated) ? $.set(updated).run(readClock(Message.ClockRead)) : updated;
			},
			ChalkTaken: ($) => $.evolve({ hand: (hand) => ({ ...hand, lastTool: "chalk", strength: INITIAL_STATE.hand.strength, tool: "chalk" }) }),
			ClockRead: ($, { browserTime }) => $.set(syncServerClock($.model, $.props.boardData, browserTime)),
			FlowerPlanted: ($, { savesLeft }) => $.set(becomeGuest(applySavesLeft($.model, $.props.boardData, savesLeft))).run(IsGuest.set(true)),
			NotesMade: ($, { noteKeys }) => $.evolve({ ownNoteKeys: (ownNoteKeys) => [...ownNoteKeys, ...noteKeys] }),
			PageOpened: ($, { browserTime }) => $.set(syncServerClock(pickRandomColour($.model, browserTime), $.props.boardData, browserTime)),
			PressedReplay: ($) => $.evolve({ isReplaying: true }),
			PressedSecretHint: ($) => $.run(scrollToSecret),
			PressedWipe: ($, { id }) => $.run(wipe({ wipedNoteIds: [id], wiperPaths: [] })),
			ReplayAdvanced: ($, { frame }) => $.evolve({ replayFrame: frame }),
			ReplayEnded: ($) => $.evolve({ isReplaying: false, replayFrame: null }),
			SavesLeftChanged: ($, { savesLeft }) => $.set(applySavesLeft($.model, $.props.boardData, savesLeft)),
			SavingPossibleAgain: ($) => $.evolve({ rateLimit: (rateLimit) => ({ ...rateLimit, isUsedUp: false }) }),
			SecretOpened: ($) => $.evolve({ secretStage: (stage) => (stage === "opening" ? "open" : stage) }),
			SecretVisibilityChanged: ($, { isVisible }) => (isVisible ? $.evolve({ secretStage: "found" }) : $.model),
			SessionChanged: ($) => {
				const updated = applySession($.model, $.reads.session);
				const previousStatus = $.model.guestStatus;
				if (updated.guestStatus !== "guest" || previousStatus === "guest") {
					return updated;
				}
				const asGuest = $.set(updated).run(IsGuest.set(true));
				return previousStatus === "stranger" ? asGuest.run(reconnectAsGuest(guestConnection)) : asGuest;
			},
			ToolChanged: ($, { hand }) => $.evolve({ hand }),
			WiperMoved: ($, { touch }) => {
				const touchIfItCanBeSaved = $.model.rateLimit.isUsedUp ? undefined : touch;
				return $.set(applyWiperTouch($.model, $.props.boardData, touchIfItCanBeSaved));
			},
			WiperPathsSaveDue: ($) => {
				const { rateLimit, ownWiperPaths, wiperPathsByNote } = $.model;
				if (rateLimit.isUsedUp || !hasUnsavedPaths(ownWiperPaths, wiperPathsByNote)) {
					return $.model;
				}
				const sentPaths = markPathsAsSent(ownWiperPaths, wiperPathsByNote);
				return $.evolve({ ownWiperPaths: sentPaths }).run(
					wipe({
						wipedNoteIds: fullyWipedNoteIds(notesWithSavedPieces($.props.boardData), ownWiperPaths, wiperPathsByNote),
						wiperPaths: pathsToSave(ownWiperPaths, sentPaths),
					}),
				);
			},
		},
		view: (h, model) => {
			const hasSession = AsyncResult.getOrElse(h.reads.session, () => null) !== null;
			const isGuest = model.guestStatus === "guest" || (model.guestStatus === "unknown" && hasSession);
			return view(h, model, h.props.boardData, isGuest);
		},
	});
	return withBoardData(board, (h, boardData) => Page(h, { props: { boardData } }));
}
