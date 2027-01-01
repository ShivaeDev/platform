import { Array as Arr, Clock, Effect, Schema, Stream } from "effect";
import type * as AsyncResult from "effect/reactivity/AsyncResult";
import type * as Atom from "effect/reactivity/Atom";
import { Command, Component, Subscription, UiAtom } from "effect/ui";
import { Html, HtmlCommand } from "effect/ui/html";
import { send } from "@shivaedev/client/ui/send.ts";
import type { Api } from "#client/Api.ts";
import { applySession } from "#client/applySession.ts";
import { BoardData, notesWithSavedPieces } from "#client/BoardData.ts";
import { PIECE_DURATION_MS } from "#client/lineAnimation.ts";
import { messageAfter } from "#client/messageAfter.ts";
import { PageMessage as Message } from "#client/PageMessage.ts";
import { pageView } from "#client/pageView.ts";
import { fullyWipedNoteIds, hasUnsavedPaths, markPathsAsSent, pathsToSave } from "#client/pathsToSave.ts";
import { SecretSection } from "#client/secret/sections.ts";
import { INITIAL_STATE, State } from "#client/state.ts";
import { applyBoardData, applySavesLeft, applyWiperTouch, needsServerClock, pickRandomColour, syncServerClock } from "#client/stateUpdates.ts";
import { WAIT_AFTER_BUCKET_IS_EMPTY } from "#client/tokenBucket.ts";
import { isWipingTool } from "#client/tools/toolbox.ts";
import { withBoardData } from "#client/withBoardData.ts";

const SECRET_OPENING_DELAY = "4600 millis";
const scrollToSecret = HtmlCommand.scrollIntoView(SecretSection, () => Component.noop, { behavior: "smooth", block: "start" });
const ReadClock = Command.make("ReadClock", {}, () => Effect.map(Clock.currentTimeMillis, (browserTime) => ({ browserTime })));

// The home page as one Effect UI component: `update` says how each message changes the state, and `pageView` draws the state. Around it,
// `withBoardData` keeps everybody's notes, their texts and lines in chalk, up to date. A new visitor sees scenes, in which they also
// put together an app to ask for (the `order`), and a flower to draw. Drawing it signs
// them in as a guest, and only guests may use chalk on the page. A few seconds later the secret opens below the flower, the live part of the page.
// Everything a guest saves counts against their rate limit, so what they wipe is saved once every half second.
export function page({ board, visitor }: Api, session: Atom.Atom<AsyncResult.AsyncResult<unknown, unknown>>) {
	const view = pageView({ board, visitor });
	function wipe(input: Parameters<typeof visitor.wipe.run>[0]) {
		return send(visitor.wipe, input).pipe(Command.match({ onFailure: () => Component.noop, onSuccess: Message.SavesLeftChanged }));
	}
	const Page = Html.component({
		message: Message,
		model: State,
		name: "Page",
		props: Schema.Struct({ boardData: BoardData }),
		reads: {
			session: { onChange: () => Message.SessionChanged(), provider: UiAtom.share(session, { name: "Session" }) },
		},
	}).make({
		init: ($) => $.set(applyBoardData(INITIAL_STATE, $.props.boardData)).run(ReadClock.make().pipe(Command.map(Message.PageOpened))),
		onPropsChange: () => Message.BoardDataChanged(),
		subscriptions: ({ model }) => [
			model.secretStage === "opening" && Subscription.make("secret-opening", messageAfter(SECRET_OPENING_DELAY, Message.SecretOpened())),
			model.rateLimit.isUsedUp && Subscription.make("token-refill", messageAfter(WAIT_AFTER_BUCKET_IS_EMPTY, Message.SavingPossibleAgain())),
			// One timer runs from the first stroke until the tool is put down and everything is saved. A timer ticks as soon as it starts, so a new one
			// for each stroke would spend a save on every stroke.
			((model.ownWiperPaths.length > 0 && isWipingTool(model.hand.tool)) || hasUnsavedPaths(model.ownWiperPaths, model.wiperPathsByNote))
				&& Subscription.make("wiper-saves", Stream.tick(PIECE_DURATION_MS).pipe(Stream.as(Message.WiperPathsSaveDue()))),
		],
		update: {
			AppOrdered: ($, { order }) => $.evolve({ order }),
			BoardDataChanged: ($) => {
				const updated = applyBoardData($.model, $.props.boardData);
				return needsServerClock(updated) ? $.set(updated).run(ReadClock.make().pipe(Command.map(Message.ClockRead))) : updated;
			},
			ChalkTaken: ($) => $.evolve({ hand: (hand) => ({ ...hand, lastTool: "chalk", strength: INITIAL_STATE.hand.strength, tool: "chalk" }) }),
			ClockRead: ($, { browserTime }) => $.set(syncServerClock($.model, $.props.boardData, browserTime)),
			NotesMade: ($, { noteKeys }) => $.evolve({ ownNoteKeys: (ownNoteKeys) => Arr.union(ownNoteKeys, noteKeys) }),
			PageOpened: ($, { browserTime }) => {
				const state = applySession(pickRandomColour($.model, browserTime), $.reads.session);
				return syncServerClock(state, $.props.boardData, browserTime);
			},
			PressedReplay: ($) => $.evolve({ isReplaying: true }),
			PressedSecretHint: ($) => $.run(scrollToSecret),
			PressedWipe: ($, { id }) => $.run(wipe({ wipedNoteIds: [id], wiperPaths: [] })),
			ReplayAdvanced: ($, { frame }) => $.evolve({ replayFrame: frame }),
			ReplayEnded: ($) => $.evolve({ isReplaying: false, replayFrame: null }),
			SavesLeftChanged: ($, { savesLeft }) => $.set(applySavesLeft($.model, $.props.boardData, savesLeft)),
			SavingPossibleAgain: ($) => $.evolve({ rateLimit: (rateLimit) => ({ ...rateLimit, isUsedUp: false }) }),
			SecretOpened: ($) => $.evolve({ secretStage: (stage) => (stage === "opening" ? "open" : stage) }),
			SecretVisibilityChanged: ($, { isVisible }) => (isVisible ? $.evolve({ secretStage: "found" }) : $.model),
			SessionChanged: ($) => applySession($.model, $.reads.session),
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
		view: (h, model) => view(h, model, h.props.boardData),
	});
	return withBoardData(board, session, (h, boardData) => Page(h, { props: { boardData } }));
}
