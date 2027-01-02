import { Clock, Effect, Fiber, Latch } from "effect";
import { screenDriver } from "#server/screenDriver.ts";
import { storyKit } from "#server/storyKit.ts";
import { watchedClock } from "#server/watchedClock.ts";
import { background } from "#test/attempt.ts";
import { fieldOf, openPage, partOf } from "#test/openPage.ts";

const PAGE = '<main><input aria-label="Food search"><output>All foods</output></main>';

// A search that asks once nobody has typed for 300 ms.
function searchAfterPause(page: HTMLElement, clock: Clock.Clock) {
	const field = fieldOf(page, "input");
	let asking: Fiber.Fiber<void> | undefined;
	field.addEventListener("input", () => {
		asking?.interruptUnsafe();
		asking = Effect.runFork(
			Effect.sleep("300 millis").pipe(
				Effect.andThen(
					Effect.sync(() => {
						partOf(page, "output").textContent = `Results for ${field.value}`;
					}),
				),
				Effect.provideService(Clock.Clock, clock),
			),
		);
	});
	return Effect.addFinalizer(() => (asking === undefined ? Effect.void : Fiber.interrupt(asking)));
}

export const timerScreen = storyKit({
	clock: "test",
	*create() {
		const clock = yield* watchedClock;
		const page = yield* openPage(PAGE);
		yield* searchAfterPause(page, clock);
		const outOfTimers = yield* Latch.make();
		const advanceNext = Effect.tap(clock.advanceNext, (advanced) => (advanced ? Effect.void : outOfTimers.open));
		return { clock: { ...clock, advanceNext }, outOfTimers, page };
	},
	inspect: ({ page }) => ({ text: page.textContent }),
	name: "timer screen",
	stages: [],
	verbs: ({ clock, outOfTimers, page }, story) => {
		const driver = screenDriver({ clock, root: page, tell: story.tell });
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
