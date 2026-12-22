import { Clock, Effect, Layer } from "effect";
import * as Atom from "effect/reactivity/Atom";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { makeClient } from "@shivaedev/contract/makeClient.ts";
import { ConnectionProvider } from "@shivaedev/react/client/useConnectionStatus.ts";
import { screenPending } from "@shivaedev/react/screenPending.ts";
import { render } from "#client/adapters/react.ts";
import { reactAct } from "#client/reactAct.ts";
import { screenDriver } from "#server/screenDriver.ts";
import { storyKit } from "#server/storyKit.ts";
import { watchedClock } from "#server/watchedClock.ts";
import { TimerSearch } from "#test/TimerSearch.tsx";

export const timerScreen = storyKit({
	clock: "test",
	*create() {
		const clock = yield* watchedClock;
		const runtime = Atom.context();
		runtime.addGlobalLayer(Layer.succeed(Clock.Clock, clock));
		const view = yield* render(
			<ConnectionProvider client={makeClient({}, { runtime })}>
				<TimerSearch />
			</ConnectionProvider>,
		);
		const pending = yield* screenPending().pipe(Effect.provideService(AtomRegistry.AtomRegistry, view.registry));
		return { clock, pending, view };
	},
	inspect: ({ view, pending }) => ({ pending: pending(), text: view.container.textContent }),
	name: "timer screen",
	stages: [],
	verbs: ({ clock, pending, view }, story) => {
		const driver = screenDriver({ act: reactAct, clock, pending, root: view.container, tell: story.tell });
		return {
			...driver,
			results: () => Effect.sync(() => driver.text("output")),
		};
	},
});
