import { Clock, Effect, Latch, Layer, Option } from "effect";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import * as Atom from "effect/reactivity/Atom";
import { makeClient } from "@shivaedev/contract/makeClient.ts";
import { ConnectionProvider } from "@shivaedev/react/client/useConnectionStatus.ts";
import { render } from "#client/adapters/react.ts";
import { reactAct } from "#client/reactAct.ts";
import { screenDriver } from "#server/screenDriver.ts";
import { storyKit } from "#server/storyKit.ts";
import { watchedClock } from "#server/watchedClock.ts";
import { background } from "#test/attempt.ts";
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
		function pending() {
			return [...view.registry.getNodes().values()].some((node) =>
				Option.exists(node.valueOption(), (value) => AsyncResult.isAsyncResult(value) && value.waiting),
			);
		}
		const outOfTimers = yield* Latch.make();
		const advanceNext = Effect.tap(clock.advanceNext, (advanced) => (advanced ? Effect.void : outOfTimers.open));
		return { clock: { ...clock, advanceNext }, outOfTimers, pending, view };
	},
	inspect: ({ view, pending }) => ({ pending: pending(), text: view.container.textContent }),
	name: "timer screen",
	stages: [],
	verbs: ({ clock, outOfTimers, pending, view }, story) => {
		const driver = screenDriver({ act: reactAct, clock, pending, root: view.container, tell: story.tell });
		const waiting = background();
		return {
			...driver,
			results: () => Effect.sync(() => driver.text("output")),
			startsWaitingFor: (text: string) => Effect.andThen(waiting.starts(text, driver.findText(text)), outOfTimers.await),
			suggests: (text: string) => {
				story.tell(`the server suggests ${JSON.stringify(text)}, which the page takes over 300 ms later`);
				return waiting.starts("suggestion", Effect.andThen(Effect.sleep("300 millis"), driver.enter("input", text)));
			},
			waitedFor: (text: string) => waiting.finished(text),
		};
	},
});
