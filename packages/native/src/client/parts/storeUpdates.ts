import { Effect, Queue, Stream } from "effect";
import type { PhonePart, PhoneShell } from "#client/PhonePart.ts";
import { type PhoneStore, phoneStore } from "#client/parts/adapters/phoneStore.ts";
import type { DownloadNews } from "#client/parts/storeAnswers.ts";
import { offerStoreUpdates, type StoreUpdate } from "#client/storeUpdate.ts";

const watchStore = Effect.fn("Native.watchStore")(function* (store: PhoneStore, { onResume }: PhoneShell) {
	const asked = yield* Queue.sliding<void>(1);
	let shown: StoreUpdate = { status: "none" };
	let downloading = false;

	// Play's dialog and its download outlive the screen that asked for them.
	const download = Effect.suspend(() => {
		const offer = shown;
		downloading = true;
		change({ status: "downloading" });
		const offerAgain = endDownload(offer);
		return store.download.pipe(
			Effect.flatMap((accepted) => (accepted ? Effect.void : offerAgain)),
			Effect.onError(() => offerAgain),
		);
	}).pipe(Effect.uninterruptible);
	const show = yield* offerStoreUpdates(
		Effect.suspend(() => {
			switch (shown.status) {
				case "available":
					return shown.inApp ? download : store.openPage;
				case "ready":
					return store.restart;
				default:
					return Effect.void;
			}
		}),
	);

	function change(next: StoreUpdate) {
		shown = next;
		show(next);
	}
	function endDownload(next: StoreUpdate) {
		return Effect.sync(() => {
			downloading = false;
			change(next);
		});
	}
	function hear(news: DownloadNews) {
		if (news === "ready") {
			return endDownload({ status: "ready" });
		}
		return news === "failed" ? endDownload({ inApp: true, status: "available" }) : Effect.sync(() => change({ ...news, status: "downloading" }));
	}
	// The store answers for the moment it was asked, so what happened since then wins.
	const check = Effect.gen(function* () {
		const before = shown;
		const offer = yield* store.offer;
		if (!downloading && shown === before) {
			change(offer);
		}
	}).pipe(Effect.catchTag("StoreUpdateFailed", ({ cause, message }) => Effect.logDebug(message, cause)));

	yield* Effect.acquireRelease(
		Effect.sync(() => onResume(() => Queue.offerUnsafe(asked, undefined))),
		(stop) => Effect.sync(stop),
	);
	yield* Queue.offer(asked, undefined);
	yield* Effect.all([Stream.runForEach(store.news, hear), Effect.forever(Effect.andThen(Queue.take(asked), check))], { concurrency: "unbounded" });
});

export const storeUpdates: PhonePart<"storeUpdates"> = {
	name: "storeUpdates",
	start: Effect.fnUntraced(function* (app, shell) {
		yield* watchStore(yield* phoneStore(app), shell);
	}),
};
