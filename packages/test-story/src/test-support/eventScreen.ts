import { Deferred, Effect, Stream, SubscriptionRef } from "effect";
import { type ScreenTarget, screenDriver } from "#server/screenDriver.ts";
import { storyKit } from "#server/storyKit.ts";
import { background } from "#test/attempt.ts";
import { drivenClock } from "#test/drivenClock.ts";
import { drivenScreen } from "#test/drivenScreen.ts";
import { openPage, partOf } from "#test/openPage.ts";

const PAGE = '<main><output aria-label="Loading">Loading</output></main>';

export const eventScreen = storyKit({
	clock: "test",
	*create() {
		const pending = yield* SubscriptionRef.make(true);
		const observing = yield* Deferred.make<void>();
		const page = yield* openPage(PAGE);
		const settings: { mode: "sampler" | "stream" | "none" } = { mode: "sampler" };
		return { clock: yield* drivenClock, ...settings, observing, page, pending, subscriptions: 0 };
	},
	inspect: ({ page, pending }) => ({ pending: SubscriptionRef.getUnsafe(pending), screen: page.innerHTML }),
	name: "screen events",
	stages: ["screen"],
	verbs: (engine, story) => {
		const { observing, page, pending } = engine;
		const stream = Stream.unwrap(
			Effect.acquireRelease(
				Effect.sync(() => {
					engine.subscriptions += 1;
					Effect.runSync(Deferred.succeed(observing, undefined));
					return SubscriptionRef.changes(pending);
				}),
				() =>
					Effect.sync(() => {
						engine.subscriptions -= 1;
					}),
			),
		);
		function sample() {
			Effect.runSync(Deferred.succeed(observing, undefined));
			return SubscriptionRef.getUnsafe(pending);
		}
		const signal = engine.mode === "stream" ? stream : sample;
		const driver = drivenScreen(
			engine.clock,
			screenDriver({
				...(engine.mode === "none" ? {} : { pending: signal }),
				root: () => partOf(page, "main"),
				tell: story.tell,
			}),
		);
		const waiting = background();
		function paint(message: string, complete = false, name = message) {
			story.tell(`render ${message}`);
			const output = partOf(page, "output");
			output.setAttribute("aria-label", name);
			output.textContent = message;
			if (complete) {
				Effect.runSync(SubscriptionRef.set(pending, false));
			}
		}
		return {
			...driver,
			cancelSettling: () => waiting.cancel("settle"),
			complete: () => SubscriptionRef.set(pending, false),
			completeAndPaint: (message: string) => Effect.sync(() => paint(message, true)),
			finished: (operation: "settle" | "find" | "findText" | "gone") => waiting.finished(operation),
			paint: (message: string) => Effect.sync(() => paint(message)),
			progress: (operation: "settle" | "find" | "findText" | "gone") => waiting.progress(operation, "waiting"),
			renameOutput: (name: string) => Effect.sync(() => paint("Loading", false, name)),
			replaceScreen: (message: string) =>
				Effect.sync(() => {
					page.innerHTML = PAGE;
					paint(message);
				}),
			startsFinding: (target: ScreenTarget) =>
				waiting
					.starts("find", driver.find(target), (element) => element.textContent ?? "")
					.pipe(Effect.andThen(engine.mode === "none" ? Effect.void : Deferred.await(observing))),
			startsFindingText: (text: string) => waiting.starts("findText", driver.findText(text)).pipe(Effect.andThen(Deferred.await(observing))),
			startsGone: (target: ScreenTarget) => waiting.starts("gone", driver.gone(target)).pipe(Effect.andThen(Deferred.await(observing))),
			startsSettling: () => waiting.starts("settle", driver.settle()).pipe(Effect.andThen(Deferred.await(observing))),
			subscriptionState: () => (engine.subscriptions === 0 ? "unsubscribed" : "subscribed"),
		};
	},
});

export const pendingStream = eventScreen.trait("screen", "the application supplies a pending stream", (engine) => {
	engine.mode = "stream";
});
export const noPending = eventScreen.trait("screen", "the application supplies no pending signal", (engine) => {
	engine.mode = "none";
});
