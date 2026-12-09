import { Clock, Effect } from "effect";
import { act } from "react";
import { expectNoReactWarnings, type Rendered, render } from "@shivaedev/test-story/client/adapters/react.ts";
import { type ScreenDriverOptions, screenDriver } from "#server/screenDriver.ts";
import { storyKit } from "#server/storyKit.ts";
import { refusal } from "#test/attempt.ts";
import { drivenClock } from "#test/drivenClock.ts";
import { type LoadingIndicator, LoadingPage } from "#test/LoadingPage.tsx";

Object.assign(globalThis, { "IS_REACT_ACT_ENVIRONMENT": true });
expectNoReactWarnings();

interface State {
	budgets: Pick<ScreenDriverOptions, "loadingTimeoutMs" | "timeoutMs">;
	clock: Effect.Success<typeof drivenClock>;
	delay: number;
	hidden: boolean;
	indicator: LoadingIndicator;
	missing: boolean;
	view?: Rendered;
}

function readyAfter(state: State) {
	return (ready: () => void) => {
		const fiber = Effect.runFork(
			Effect.sleep(state.delay).pipe(
				Effect.andThen(
					Effect.sync(() => {
						act(ready);
					}),
				),
				Effect.provideService(Clock.Clock, state.clock.boundary),
			),
		);
		return () => fiber.interruptUnsafe();
	};
}

export const loadingScreen = storyKit({
	after: {
		*screen(state) {
			state.view = yield* render(<LoadingPage {...state} onReady={readyAfter(state)} />);
		},
	},
	clock: "test",
	create: () =>
		Effect.map(
			drivenClock,
			(clock): State => ({ budgets: { loadingTimeoutMs: 500, timeoutMs: 40 }, clock, delay: 120, hidden: false, indicator: "none", missing: false }),
		),
	inspect: ({ view }) => ({ screen: view?.container.ownerDocument.body.innerHTML }),
	name: "loading screen",
	stages: ["screen"],
	verbs: (state, story) => {
		const view = state.view;
		if (view === undefined) {
			throw new Error("The loading screen is not open");
		}
		const root = view.container.firstElementChild;
		if (!(root instanceof HTMLElement)) {
			throw new Error("The loading screen has no root");
		}
		const driver = screenDriver({ ...state.budgets, act, root, tell: story.tell });
		let elapsed = 0;
		function timed<A>(action: Effect.Effect<A>) {
			return Effect.gen(function* () {
				const started = state.clock.boundary.currentTimeMillisUnsafe();
				const result = yield* state.clock.drive(action);
				elapsed = state.clock.boundary.currentTimeMillisUnsafe() - started;
				return result;
			});
		}
		return {
			clickSave: () => timed(driver.find({ name: "Save", role: "button" }).pipe(Effect.andThen(driver.click({ name: "Save", role: "button" })))),
			elapsed: () => Effect.sync(() => elapsed),
			find: (options?: { readonly timeout?: number }) => timed(refusal(driver.find({ name: "Save", role: "button" }, options))),
			findScoped: () => timed(refusal(driver.within(".controls").find({ name: "Save", role: "button" }))),
			findSearchByRole: () => timed(refusal(driver.find({ name: "Search", role: "textbox" }))),
			findText: () => timed(refusal(driver.findText("Save"))),
			searchByRoleGone: () => timed(refusal(driver.gone({ name: "Search", role: "textbox" }))),
			text: () => Effect.sync(() => driver.text()),
		};
	},
});

export function loading(indicator: LoadingIndicator) {
	return loadingScreen.trait("screen", `the screen shows ${indicator}`, (state) => {
		state.indicator = indicator;
	});
}

export const hiddenLoading = loadingScreen.trait("screen", "the loading indicator is hidden", (state) => {
	state.hidden = true;
});

export const stuckLoading = loadingScreen.trait("screen", "loading never finishes within the longer budget", (state) => {
	state.delay = 60_000;
});

export const missingSave = loadingScreen.trait("screen", "loading ends without a Save button", (state) => {
	state.missing = true;
});

export const defaultBudgets = loadingScreen.trait("screen", "rendering takes longer than the default find budget", (state) => {
	state.delay = 3300;
	state.budgets = {};
});
