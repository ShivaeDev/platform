import { Effect } from "effect";
import { act } from "react";
import { expectNoReactWarnings, render } from "@shivaedev/test-story/client/adapters/react.ts";
import { type ScreenTarget, screenDriver } from "#server/screenDriver.ts";
import { storyKit } from "#server/storyKit.ts";
import { background } from "#test/attempt.ts";
import { drivenClock } from "#test/drivenClock.ts";
import { drivenScreen } from "#test/drivenScreen.ts";
import { type MemoryHistory, memoryHistory } from "#test/memoryHistory.ts";
import { WaitPage } from "#test/WaitPage.tsx";

expectNoReactWarnings();

export const waitScreen = storyKit({
	clock: "test",
	*create() {
		Object.assign(globalThis, { "IS_REACT_ACT_ENVIRONMENT": true });
		const previous = window.location.href;
		window.location.href = "http://localhost:3000/app";
		yield* Effect.addFinalizer(() =>
			Effect.sync(() => {
				window.location.href = previous;
			}),
		);
		const view = yield* Effect.acquireRelease(
			Effect.promise(() => render(<WaitPage />)),
			(mounted) => Effect.promise(mounted.unmount),
		);
		const router: { history: MemoryHistory | undefined } = { history: undefined };
		return { clock: yield* drivenClock, reportsPending: false, view, ...router };
	},
	inspect: ({ history, view }) => ({
		location: window.location.href,
		router: history?.location.href,
		screen: view.container.ownerDocument.body.innerHTML,
	}),
	name: "screen waits",
	stages: ["screen"],
	verbs: ({ clock, history, reportsPending, view }, story) => {
		const driver = drivenScreen(
			clock,
			screenDriver({
				act: async (action) => {
					await act(action);
				},
				...(history === undefined ? {} : { history }),
				...(reportsPending ? { pending: () => false } : {}),
				root: view.container,
				tell: story.tell,
			}),
		);
		const waits = background();
		return {
			...driver,
			cancelWait: () => waits.cancel("wait"),
			finished: () => waits.finished("wait"),
			location: () => window.location.href,
			navigationObserver: () => (Object.hasOwn(window.location, "href") ? "observing" : "released"),
			progress: () => waits.progress("wait", "waiting"),
			routerGoes: (path: string) => {
				story.tell(`the app's router moves to ${path} on its memory history`);
				history?.push(path);
			},
			routerObserver: () => ((history?.listeners() ?? 0) > 0 ? "observing" : "released"),
			startsFindingText: (text: string | RegExp) => waits.starts("wait", driver.findText(text), (element) => element.className),
			startsGone: (target: ScreenTarget) => waits.starts("wait", driver.gone(target)),
			startsNavigation: (prefix: string) => waits.starts("wait", driver.navigatedAway(prefix)),
			unmount: () => Effect.promise(view.unmount),
		};
	},
});

export const pendingSignal = waitScreen.trait("screen", "the screen reports no pending application work", (state) => {
	state.reportsPending = true;
});

export const routedInMemory = waitScreen.trait("screen", "the app routes on a memory history at /app", (state) => {
	state.history = memoryHistory("/app");
});

export const duplicateText = waitScreen.trait("screen", "two visible readouts can have the same text", ({ view }) =>
	Effect.promise(() => view.render(<WaitPage duplicate />)),
);

export const openDialog = waitScreen.trait("screen", "Preferences is open in a portal", ({ view }) =>
	screenDriver({
		act: async (action) => {
			await act(action);
		},
		root: view.container,
		tell: () => undefined,
	}).click({ name: "Preferences", role: "button" }),
);

export const disabledSelect = waitScreen.trait("screen", "the plan select is disabled", ({ view }) =>
	Effect.promise(() => view.render(<WaitPage disabled />)),
);
