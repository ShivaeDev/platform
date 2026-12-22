import { Context, Effect, Latch, Queue } from "effect";

const make = Effect.gen(function* () {
	const answers = yield* Latch.make(true);
	const saves = yield* Latch.make(true);
	const waiting = yield* Queue.unbounded<string>();
	const read: string[] = [];
	const broken = new Set<string>();
	return { answers, broken, read, saves, waiting };
});

// Whose notes a handler has read, in order. A refused person must leave no line here.
export class Readings extends Context.Service<Readings, Effect.Success<typeof make>>()("@shivaedev/contract/test/notes/Readings") {
	static readonly make = make;
}

// The answer waits after its reads, so a story can let a write happen that this answer does not hold yet.
export const reading = Effect.fnUntraced(function* <A, E, R>(question: string, reads: Effect.Effect<A, E, R>) {
	const { answers, read, waiting } = yield* Readings;
	read.push(question);
	const found = yield* reads;
	if (!answers.isOpen()) {
		yield* Queue.offer(waiting, question);
	}
	yield* answers.await;
	return found;
});

export const saving = Readings.use(({ saves, waiting }) => {
	const waits = saves.isOpen() ? Effect.void : Queue.offer(waiting, "a change to save");
	return Effect.andThen(waits, saves.await);
});
