import * as AsyncResult from "effect/reactivity/AsyncResult";
import * as Atom from "effect/reactivity/Atom";
import type { ContractClient } from "#makeClient.ts";
import type { Notes } from "#test/notes/Notes.ts";
import type { TripsClient } from "#test/trips/Client.ts";
import { titles, tripWords } from "#test/trips/words.ts";

export const FIRST_TICKET = 9_007_199_254_740_993n;

export const questions = {
	"alice's notes": { payload: { owner: "alice" }, query: "of" },
	"bob's notes": { payload: { owner: "bob" }, query: "of" },
	"every note": { payload: undefined, query: "all" },
	"my notes": { payload: undefined, query: "mine" },
} as const;
export type Question = keyof typeof questions;

export function pageViews({ notes, trips }: { readonly notes: ContractClient<typeof Notes>; readonly trips: ContractClient<typeof TripsClient> }) {
	return {
		"alice's day 2": notes.ofDay.query({ day: 2, owner: "alice" }),
		"alice's notes": notes.of.query({ owner: "alice" }),
		"bob's notes": notes.of.query({ owner: "bob" }),
		"every note": notes.all.query(),
		"my lists": notes.lists.query(),
		"my notes": notes.mine.query(),
		"my trips": Atom.map(trips.mine.query(), AsyncResult.map(titles)),
		"note 1": notes.one.query({ id: 1 }),
		"the first trip": Atom.map(trips.one.query({ ticket: FIRST_TICKET }), AsyncResult.map(tripWords)),
		"the notes read by unmarked SQL": notes.unmarked.query(),
		"the trip by SQL": notes.shared.query({ list: "trip" }),
		"the wall": notes.wall.query(),
	};
}
export type View = keyof ReturnType<typeof pageViews>;
