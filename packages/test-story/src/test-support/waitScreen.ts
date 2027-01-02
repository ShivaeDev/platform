import { Effect } from "effect";
import { type ScreenTarget, screenDriver } from "#server/screenDriver.ts";
import { storyKit } from "#server/storyKit.ts";
import { background } from "#test/attempt.ts";
import { drivenClock } from "#test/drivenClock.ts";
import { drivenScreen } from "#test/drivenScreen.ts";
import { waitPage } from "#test/waitPage.ts";

export const waitScreen = storyKit({
	clock: "test",
	*create() {
		const previous = window.location.href;
		window.location.href = "http://localhost:3000/app";
		yield* Effect.addFinalizer(() =>
			Effect.sync(() => {
				window.location.href = previous;
			}),
		);
		const page = yield* waitPage;
		return { clock: yield* drivenClock, page, reportsPending: false };
	},
	inspect: ({ page }) => ({ location: window.location.href, screen: page.ownerDocument.body.innerHTML }),
	name: "screen waits",
	stages: ["screen"],
	verbs: ({ clock, reportsPending, page }, story) => {
		const driver = drivenScreen(
			clock,
			screenDriver({
				...(reportsPending ? { pending: () => false } : {}),
				root: page,
				tell: story.tell,
			}),
		);
		const waits = background();
		return {
			...driver,
			finished: () => waits.finished("wait"),
			location: () => window.location.href,
			navigationObserver: () => (Object.hasOwn(window.location, "href") ? "observing" : "released"),
			progress: () => waits.progress("wait", "waiting"),
			startsFindingText: (text: string | RegExp) => waits.starts("wait", driver.findText(text), (element) => element.className),
			startsGone: (target: ScreenTarget) => waits.starts("wait", driver.gone(target)),
			startsNavigation: (prefix: string) => waits.starts("wait", driver.navigatedAway(prefix)),
			unmount: () => Effect.sync(() => page.remove()),
		};
	},
});

export const pendingSignal = waitScreen.trait("screen", "the screen reports no pending application work", (state) => {
	state.reportsPending = true;
});

export const openDialog = waitScreen.trait("screen", "Preferences is open outside the page's root", ({ page }) =>
	screenDriver({
		root: page,
		tell: () => undefined,
	}).click({ name: "Preferences", role: "button" }),
);
