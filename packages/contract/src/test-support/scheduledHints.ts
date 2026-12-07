import { Effect, Scheduler, Stream } from "effect";
import * as Reactivity from "effect/reactivity/Reactivity";
import { invalidationKeys } from "@shivaedev/changes/keys.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { makeLiveServer } from "#makeLiveServer.ts";
import { hintWords, times } from "#test/answers.ts";
import { notes } from "#test/notes.ts";

const scheduledHintsEngine = Effect.gen(function* () {
	const scheduler = yield* Scheduler.Scheduler;
	const reactivity = yield* Reactivity.Reactivity;
	const tasks: Array<() => void> = [];
	const dispatcher: Scheduler.SchedulerDispatcher = {
		flush: () => {
			for (const task of tasks.splice(0)) {
				task();
			}
		},
		scheduleTask: (task) => tasks.push(task),
	};
	const server = yield* makeLiveServer.pipe(
		Effect.provideService(Scheduler.Scheduler, {
			executionMode: scheduler.executionMode,
			makeDispatcher: () => dispatcher,
			shouldYield: (fiber) => scheduler.shouldYield(fiber),
		}),
	);
	// The stream's consumer reads only when a story asks for the next hint, so dispatched hints wait behind a stalled subscription.
	const pull = yield* Stream.toPull(server.stream([notes.item(1), notes.item(2)]));
	const nextHint = Effect.map(pull, (hints) => hints[0]);
	yield* nextHint;
	return { dispatcher, nextHint, reactivity, tasks };
});

export const scheduledHints = storyKit({
	create: () => scheduledHintsEngine,
	layer: Reactivity.layer,
	name: "runtime-scheduled live hints",
	stages: [],
	verbs: ({ dispatcher, nextHint, reactivity, tasks }, story) => ({
		change: (id: number) => {
			story.tell(`note ${id} changes while the runtime scheduler holds dispatch`);
			return reactivity.invalidate(invalidationKeys([notes.item(id)]));
		},
		changeEachDispatched: (count: number) => {
			story.tell(`notes 1 and 2 change in turn ${count} times, each change dispatched before the subscription reads its hints`);
			return Effect.forEach(
				Array.from({ length: count }, (_, index) => (index % 2) + 1),
				(id) =>
					Effect.andThen(
						reactivity.invalidate(invalidationKeys([notes.item(id)])),
						Effect.sync(() => dispatcher.flush()),
					),
				{ discard: true },
			);
		},
		dispatch: () => {
			story.tell("the runtime scheduler dispatches its pending work");
			return Effect.sync(() => dispatcher.flush());
		},
		nextHint: () => Effect.map(nextHint, hintWords),
		scheduledBatches: () => Effect.sync(() => `scheduled ${times(tasks.length)}`),
	}),
});
