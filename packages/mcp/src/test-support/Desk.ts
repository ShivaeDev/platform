import { Deferred, Effect, Queue } from "effect";

export type Desk = Effect.Success<typeof openDesk>;

// What the story's tools share with the story: who is waiting in a tool, and whether the file a tool reads is open.
export const openDesk = Effect.gen(function* () {
	const file: { state: "closed" | "open" } = { state: "closed" };
	return {
		file,
		fileClosed: yield* Deferred.make<void>(),
		fileOpened: yield* Deferred.make<void>(),
		meeting: yield* Queue.unbounded<string>(),
		meetingEnds: yield* Deferred.make<void>(),
	};
});
