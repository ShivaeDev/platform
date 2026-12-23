import { Context, Effect, Latch, Queue } from "effect";
import { NotFound, ServiceUnavailable } from "@shivaedev/errors/taxonomy.ts";

export type ListsFault = "are being moved" | "cannot be reached" | "break the server";

const make = Effect.gen(function* () {
	const answers = yield* Latch.make(true);
	const saves = yield* Latch.make(true);
	const replies = yield* Latch.make(true);
	const catchUps = yield* Latch.make(true);
	const waiting = yield* Queue.unbounded<string>();
	const read: string[] = [];
	const lists: { fault: ListsFault | undefined } = { fault: undefined };
	const nextCatchUp = { breaks: false };
	return { answers, catchUps, lists, nextCatchUp, read, replies, saves, waiting };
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

function held(gate: "catchUps" | "replies" | "saves", what: string) {
	return Readings.use((readings) => {
		const waits = readings[gate].isOpen() ? Effect.void : Queue.offer(readings.waiting, what);
		return Effect.andThen(waits, readings[gate].await);
	});
}

export const saving = held("saves", "a change to save");
export const replying = held("replies", "the answer to a saved change");
export const catchingUp = held("catchUps", "the end of a catch-up");
export const startingCatchUp = Readings.use(({ nextCatchUp }) => {
	const { breaks } = nextCatchUp;
	nextCatchUp.breaks = false;
	return breaks ? Effect.die(new Error("the server broke on a catch-up")) : Effect.void;
});

function listsFail(fault: ListsFault) {
	switch (fault) {
		case "are being moved":
			return Effect.fail(new NotFound({ message: "Your lists are being moved" }));
		case "cannot be reached":
			return Effect.fail(new ServiceUnavailable({ message: "Your lists are out of reach" }));
		case "break the server":
			return Effect.die(new Error("disk /var/notes is full"));
	}
}

export const listsReachable = Effect.fnUntraced(function* (person: string) {
	const { lists, read } = yield* Readings;
	if (lists.fault !== undefined) {
		read.push(`${person}'s lists in vain`);
		yield* listsFail(lists.fault);
	}
});
