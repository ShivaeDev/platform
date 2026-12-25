import { Clock, Effect, SubscriptionRef } from "effect";
import { render } from "@shivaedev/test-story/client/adapters/react.ts";
import { reactAct } from "#client/reactAct.ts";
import { type ScreenDriver, screenDriver } from "#server/screenDriver.ts";
import { storyKit } from "#server/storyKit.ts";
import { refusal } from "#test/attempt.ts";
import { drivenClock } from "#test/drivenClock.ts";
import { type LoadingIndicator, LoadingPage } from "#test/LoadingPage.tsx";

interface Loading {
	readonly delay?: number;
	readonly hidden?: boolean;
	readonly indicator: LoadingIndicator;
	readonly scope?: string;
	readonly signalled?: boolean;
	readonly timeout?: number;
}

const SAVE = { name: "Save", role: "button" } as const;
const SEARCH = { name: "Search", role: "textbox" } as const;

export const loadingScreen = storyKit({
	clock: "test",
	create: () => ({}),
	name: "loading screen",
	stages: [],
	verbs: (_engine, story) => {
		function timed(wait: (driver: ScreenDriver<unknown>, loading: Loading) => Effect.Effect<unknown, unknown>) {
			return Effect.fnUntraced(function* (loading: Loading) {
				const { delay = 5000, hidden = false, indicator, scope, signalled = false } = loading;
				story.tell(`the screen shows ${indicator}${hidden ? ", hidden" : ""}, and loads for ${delay} ms`);
				const clock = yield* drivenClock;
				const requests = yield* SubscriptionRef.make(true);
				function readyAfter(ready: () => void) {
					const fiber = Effect.runFork(
						Effect.sleep(delay).pipe(
							Effect.andThen(SubscriptionRef.set(requests, false)),
							// A client is done a moment before the page shows its answer.
							Effect.andThen(Effect.sleep(signalled ? 20 : 0)),
							Effect.andThen(Effect.sync(() => reactAct(ready))),
							Effect.provideService(Clock.Clock, clock.boundary),
						),
					);
					return () => fiber.interruptUnsafe();
				}
				const view = yield* render(<LoadingPage hidden={hidden} indicator={indicator} loads={readyAfter} />);
				const root = view.container.firstElementChild;
				if (!(root instanceof HTMLElement)) {
					throw new Error("The loading screen has no root");
				}
				const driver = screenDriver({ act: reactAct, root, tell: story.tell, ...(signalled ? { pending: SubscriptionRef.changes(requests) } : {}) });
				const started = clock.boundary.currentTimeMillisUnsafe();
				const result = yield* clock.drive(refusal(wait(scope === undefined ? driver : driver.within(scope), loading)));
				return `${result} after ${clock.boundary.currentTimeMillisUnsafe() - started} ms`;
			}, Effect.scoped);
		}
		return {
			findsSave: timed((driver, { timeout }) => driver.find(SAVE, timeout === undefined ? {} : { timeout })),
			findsSaveText: timed((driver) => driver.findText("Save")),
			findsSearchByRole: timed((driver) => driver.find(SEARCH)),
			losesSearchByRole: timed((driver) => driver.gone(SEARCH)),
			settles: timed((driver) => driver.settle()),
		};
	},
});
