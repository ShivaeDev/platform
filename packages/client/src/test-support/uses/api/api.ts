import { Schema } from "effect";
import { both } from "#test/uses/api/both.ts";
import { coaching } from "#test/uses/api/coaching.ts";
import { content } from "#test/uses/api/content.ts";
import { health } from "#test/uses/api/health.ts";
import { tally } from "#test/uses/api/tally.ts";
import { db } from "#test/uses/db.ts";
import { host } from "#test/uses/host/host.ts";
import { own } from "#test/uses/host/own.ts";
import type { NoteLocked } from "#test/uses/host/refusals.ts";

const { command, query } = host;
const Id = { id: Schema.String };

// Stands in for the `api` that `connect` gives an app.
export const api = {
	...both,
	...coaching,
	...content,
	...health,
	...tally,
	notes: {
		get: query("notes.get", ({ id }: { readonly id: string }) => db.notes.find((each) => each.id === id)?.words ?? null, own<NoteLocked>()),
		list: query("notes.list", (_: undefined) => db.notes),
		remove: command("notes.remove", Id, ({ id }) => {
			db.notes = db.notes.filter((each) => each.id !== id);
			return null;
		}),
		write: command(
			"notes.write",
			{ ...Id, words: Schema.String },
			({ id, words }) => {
				db.notes = db.notes.map((each) => (each.id === id ? { id, words } : each));
				return words;
			},
			own<NoteLocked>(),
		),
	},
};
