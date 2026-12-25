import { Clock, Effect, Exit, Queue, Stream } from "effect";
import type { PhonePart, PhoneShell } from "#client/PhonePart.ts";
import { type PhoneStore, phoneStore } from "#client/parts/adapters/phoneStore.ts";
import { offerNewer } from "#client/parts/offerNewer.ts";
import { resumes } from "#client/parts/resumes.ts";
import { DOWNLOADED, type DownloadNews, type StoreOffer } from "#client/parts/storeAnswers.ts";

const watchStore = Effect.fn("Native.watchStore")(function* (store: PhoneStore, shell: PhoneShell) {
	const partClock = yield* Clock.Clock;
	let shown: StoreOffer;
	let taken: StoreOffer;

	// Play's dialog and its download outlive the screen that asked for them. The offer stays until the person has answered the dialog.
	const download = Effect.suspend(() => {
		const offer = shown;
		taken = offer;
		return store.download.pipe(
			Effect.onExit((exit) =>
				Effect.sync(() => {
					if (Exit.isFailure(exit) || !exit.value) {
						taken = undefined;
					} else if (shown === offer) {
						change("downloading");
					}
				}),
			),
		);
	}).pipe(Effect.uninterruptible);
	const steps = { download, install: store.restart, store: store.openPage };

	function change(next: StoreOffer) {
		shown = next;
		offerNewer({
			store: typeof next === "object" ? { ...next, take: Effect.provideService(steps[next.by], Clock.Clock, partClock) } : next,
		});
	}
	function hear(news: DownloadNews) {
		return Effect.sync(() => {
			if (news === "downloading") {
				return change(news);
			}
			const offer = news === "ready" ? DOWNLOADED : taken;
			taken = undefined;
			change(offer);
		});
	}
	// The store answers for the moment it was asked, so what happened since then wins.
	const check = Effect.gen(function* () {
		const before = shown;
		const offer = yield* store.offer;
		if (taken === undefined && shown === before) {
			change(offer);
		}
	}).pipe(Effect.catchTag("NativeFailed", ({ cause, message }) => Effect.logDebug(message, cause)));

	yield* Effect.addFinalizer(() => Effect.sync(() => offerNewer({ store: undefined })));
	const resumed = yield* resumes(shell);
	yield* Effect.all([Stream.runForEach(store.news, hear), Effect.forever(Effect.andThen(check, Queue.take(resumed)))], { concurrency: "unbounded" });
});

export const storeUpdates: PhonePart<"storeUpdates"> = {
	name: "storeUpdates",
	start: Effect.fnUntraced(function* (app, shell) {
		yield* watchStore(yield* phoneStore(app), shell);
	}),
};
