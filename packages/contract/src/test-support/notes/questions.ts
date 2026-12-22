import type { ContractClient } from "#makeClient.ts";
import type { Notes } from "#test/notes/Notes.ts";

export const questions = {
	"alice's notes": { payload: { owner: "alice" }, query: "of" },
	"bob's notes": { payload: { owner: "bob" }, query: "of" },
	"every note": { payload: undefined, query: "all" },
	"my notes": { payload: undefined, query: "mine" },
} as const;
export type Question = keyof typeof questions;

export function notesViews(notes: ContractClient<typeof Notes>) {
	return {
		"alice's day 2": notes.ofDay.query({ day: 2, owner: "alice" }),
		"alice's notes": notes.of.query({ owner: "alice" }),
		"bob's notes": notes.of.query({ owner: "bob" }),
		"every note": notes.all.query(),
		"my lists": notes.lists.query(),
		"my notes": notes.mine.query(),
		"note 1": notes.one.query({ id: 1 }),
		"the notes read by unmarked SQL": notes.unmarked.query(),
		"the trip by SQL": notes.shared.query({ list: "trip" }),
		"the wall": notes.wall.query(),
	};
}
export type View = keyof ReturnType<typeof notesViews>;
