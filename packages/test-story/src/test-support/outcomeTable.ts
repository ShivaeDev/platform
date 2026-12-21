import { Data, Effect } from "effect";
import { storyKit } from "#server/storyKit.ts";

export class ReadoutUnavailable extends Data.TaggedError("ReadoutUnavailable")<{ readonly message: string }> {}

export const outcomeTable = storyKit({
	create: () => {
		const loop: { readonly name: string; self?: unknown } = { name: "loop" };
		loop.self = loop;
		return { count: 0, loop };
	},
	name: "outcome table",
	stages: [],
	verbs: (state, story) => ({
		collections: () => Effect.sync(() => ({ readings: [new Map([["count", state.count]])], tags: new Set(["counted"]) })),
		count: () => Effect.sync(() => state.count),
		details: () => Effect.sync(() => ({ counter: { reading: { value: state.count }, status: "ready" }, status: "ready" })),
		loop: () => Effect.sync(() => state.loop),
		next: () => {
			story.tell(`read after ${state.count} readings`);
			return Effect.gen(function* () {
				yield* Effect.yieldNow;
				state.count += 1;
				story.tell(`received reading ${state.count}`);
				return state.count;
			});
		},
		unavailable: (): Effect.Effect<number, ReadoutUnavailable> => Effect.fail(new ReadoutUnavailable({ message: "the counter is unavailable" })),
	}),
});
