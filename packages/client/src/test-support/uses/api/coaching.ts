import { Effect, Schema } from "effect";
import type * as Atom from "effect/reactivity/Atom";
import type { RunOptions } from "@shivaedev/contract/Bound.ts";
import { db } from "#test/uses/db.ts";
import { host } from "#test/uses/host/host.ts";
import { SELF } from "#test/uses/host/self.ts";
import { whose } from "#ui/whose.ts";

const { command, query } = host;
const Id = { id: Schema.String };
function photosOf(person: string) {
	return db.photosOf[person] ?? (person === SELF ? db.photos : []);
}
// As a bound operation of a real client: it asks for whoever is signed in, or for the subject that `forSubject` gave it.
const plans = query("training.plan", (subject: string) => db.days[subject] ?? []);
const receive = command("training.receiveDay", { client: Schema.String, name: Schema.String }, ({ client, name }) => {
	const saved = { id: `${client}-new`, name };
	db.days = { ...db.days, [client]: [...(db.days[client] ?? []), saved] };
	return saved;
});
function subjectOf(options: RunOptions | Atom.FnContext | undefined) {
	return typeof options === "object" && "subject" in options && typeof options.subject === "string" ? options.subject : "ada";
}
const runtime = {};

export const coaching = {
	bodyPhotos: whose({
		remove: command("bodyPhotos.remove", Id, ({ id }, person) => {
			const removed = photosOf(person).find((each) => each.id === id);
			db.photosOf = { ...db.photosOf, [person]: photosOf(person).filter((each) => each.id !== id) };
			return removed ?? { day: "", id };
		}),
		restore: command("bodyPhotos.restore", { day: Schema.String, id: Schema.String }, (set, person) => {
			db.photosOf = { ...db.photosOf, [person]: [...photosOf(person), set] };
			return null;
		}),
		sets: query("bodyPhotos.sets", (_: undefined, person) => photosOf(person)),
	}),
	clients: {
		notes: query("clients.notes", ({ clientId }: { readonly clientId: string }) => db.clientNotes[clientId] ?? []),
		// `forSubject` knows a command of a contract by its runtime.
		write: { ...command("clients.write", { note: Schema.String }, () => null), runtime: null },
	},
	coaching: {
		clients: query("coaching.clients", (_: undefined) => [
			{ id: "cleo", name: "Cleo" },
			{ id: "dan", name: "Dan" },
		]),
	},
	training: {
		createDay: { ...command("training.createDay", { name: Schema.String }, ({ name }) => ({ id: "d9", name })), runtime },
		plan: {
			query: (_?: undefined, options?: RunOptions) => plans.query(subjectOf(options)),
			run: (_: undefined, _options?: RunOptions | Atom.FnContext) => Effect.void,
			runtime,
		},
		receiveDay: {
			name: "training.receiveDay",
			run: ({ name }: { readonly name: string }, options?: RunOptions | Atom.FnContext) => receive.run({ client: subjectOf(options), name }),
			runtime,
		},
	},
};
