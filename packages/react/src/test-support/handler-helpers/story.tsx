import { Clock, Effect, Layer } from "effect";
import * as Atom from "effect/reactivity/Atom";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { TestClock } from "effect/testing";
import { reactAct } from "@shivaedev/test-story/client/reactAct.ts";
import { screenDriver } from "@shivaedev/test-story/server/screenDriver.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { screenPending } from "#screenPending.ts";
import { Panel } from "#test/handler-helpers/Panel.tsx";
import { Screen } from "#test/Screen.ts";

export const handlers = storyKit({
	after: {
		screen: (engine) =>
			engine.screen.act("the controls render", () => engine.view.render(<Panel browser={engine.state.browser} runtime={engine.runtime} />)),
	},
	clock: "test",
	*create() {
		yield* TestClock.setTime(123_000);
		const clock = yield* Clock.Clock;
		const state = { browser: false };
		const runtime = Atom.runtime(Layer.succeed(Clock.Clock, clock));
		const screen = new Screen(() => undefined);
		const view = yield* screen.open();
		const pending = yield* screenPending().pipe(Effect.provideService(AtomRegistry.AtomRegistry, view.registry));
		return { pending, run: Effect.runPromiseWith(yield* Effect.context()), runtime, screen, state, view };
	},
	inspect: ({ view }) => ({ screen: view.container.textContent }),
	name: "React handler helpers",
	stages: ["screen"],
	verbs: ({ pending, run, screen, view }, story) => {
		screen.tell = story.tell;
		const driver = screenDriver({ act: reactAct, pending, root: view.container, tell: story.tell });
		return {
			click: (name: string) => driver.click({ name, role: "button" }),
			passes: (millis: number) => screen.act(`${millis} milliseconds pass`, () => run(TestClock.adjust(millis))),
			settle: () => driver.settle(),
			shown: (field: string) => Effect.sync(() => view.container.querySelector(`[data-${field}]`)?.textContent),
		};
	},
});

export const browserServices = handlers.trait("screen", "the default browser services are used", ({ state }) => {
	state.browser = true;
});
