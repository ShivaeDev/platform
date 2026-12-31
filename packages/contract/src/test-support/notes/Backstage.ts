import { Context, Data, Effect, Latch, Option, Queue } from "effect";
import { SqlClient } from "effect/sql";
import { NotFound, ServiceUnavailable } from "@shivaedev/errors/taxonomy.ts";
import type { Viewer } from "#readPolicy.ts";

export interface Faults {
	readonly lists?: "are being moved" | "break the server" | "cannot be reached";
	readonly nextCatchUp?: "breaks the server" | undefined;
	readonly roster?: "is down";
	readonly trips?: "break the server" | "overload the database";
}

export const make = Effect.gen(function* () {
	const gates = {
		answers: yield* Latch.make(true),
		catchUps: yield* Latch.make(true),
		replies: yield* Latch.make(true),
		saves: yield* Latch.make(true),
	};
	const faults: Faults = {};
	const asked: string[] = [];
	const read: string[] = [];
	const guests = new Map<string, Set<string>>();
	return { admins: new Set<string>(), asked, faults, gates, guests, read, waiting: yield* Queue.unbounded<string>() };
});

// What a story sees and steers inside the server. `read` holds whose notes a handler has read, so a refused person must leave no line there.
export class Backstage extends Context.Service<Backstage, Effect.Success<typeof make>>()("@shivaedev/contract/test/notes/Backstage") {}

export type Gate = keyof Backstage["Service"]["gates"];

export function held(gate: Gate, what: string) {
	return Backstage.use(({ gates, waiting }) => Effect.andThen(gates[gate].isOpen() ? Effect.void : Queue.offer(waiting, what), gates[gate].await));
}

// The answer waits after its reads, so a story can let a write happen that this answer does not hold yet.
export const reading = Effect.fnUntraced(function* <A, E, R>(question: string, reads: Effect.Effect<A, E, R>) {
	(yield* Backstage).read.push(question);
	const found = yield* reads;
	yield* held("answers", question);
	return found;
});

export const startingCatchUp = Backstage.use((backstage) => {
	const { nextCatchUp } = backstage.faults;
	backstage.faults = { ...backstage.faults, nextCatchUp: undefined };
	return nextCatchUp === undefined ? Effect.void : Effect.die(new Error("the server broke on a catch-up"));
});

export const listsReachable = Effect.fnUntraced(function* (person: string) {
	const { faults, read } = yield* Backstage;
	if (faults.lists !== undefined) {
		read.push(`${person}'s lists in vain`);
	}
	if (faults.lists === "are being moved") {
		yield* new NotFound({ message: "Your lists are being moved" });
	} else if (faults.lists === "cannot be reached") {
		yield* new ServiceUnavailable({ message: "Your lists are out of reach" });
	} else if (faults.lists === "break the server") {
		yield* Effect.die(new Error("disk /var/notes is full"));
	}
});

export const tripsReachable = Effect.gen(function* () {
	const { trips } = (yield* Backstage).faults;
	if (trips === "break the server") {
		yield* Effect.die(new Error("disk /var/trips is full"));
	} else if (trips === "overload the database") {
		const sql = yield* SqlClient.SqlClient;
		yield* sql.withTransaction(Effect.andThen(sql`set local statement_timeout = 1`, sql`select pg_sleep(5)`));
	}
});

class RosterUnavailable extends Data.TaggedError("RosterUnavailable") {
	readonly isRetryable = true;
}

const asksRoster = Effect.fnUntraced(function* (
	viewer: Option.Option<Viewer>,
	about: string,
	allows: (person: string, backstage: Backstage["Service"]) => boolean,
) {
	const backstage = yield* Backstage;
	backstage.asked.push(`may ${Option.match(viewer, { onNone: () => "a visitor", onSome: ({ id }) => id })} read ${about}?`);
	return backstage.faults.roster === undefined ? Option.exists(viewer, ({ id }) => allows(id, backstage)) : yield* new RosterUnavailable();
});

export function isAdmin(viewer: Option.Option<Viewer>) {
	return asksRoster(viewer, "every note", (person, { admins }) => admins.has(person));
}

export function mayRead(owner: string, viewer: Option.Option<Viewer>) {
	return asksRoster(viewer, `${owner}'s notes`, (person, { guests }) => person === owner || guests.get(owner)?.has(person) === true);
}
