import { Effect, Option } from "effect";
import * as Reactivity from "effect/reactivity/Reactivity";
import { invalidationKeys } from "@shivaedev/changes/keys.ts";
import { recordRead } from "@shivaedev/changes/readRecorder.ts";
import { Conflict } from "@shivaedev/errors/taxonomy.ts";
import { ItemRepeated, Note, NoteStore, notes, type Owned, TitleTaken } from "#test/notes/Store.ts";

const INFERRED = { inferred: true };

function capitalized(title: string) {
	return `${title.slice(0, 1).toUpperCase()}${title.slice(1)}`;
}

// Notes in the host's memory. Reads and writes name the same keys a SQL repository would, so open screens hear of each write.
export const memoryStore = Effect.gen(function* () {
	const reactivity = yield* Reactivity.Reactivity;
	const stored = new Map<number, Owned<Note>>();
	const write = Effect.fnUntraced(function* ({ owner, ...note }: Owned<Note>) {
		const title = capitalized(note.title);
		for (const other of stored.values()) {
			if (other.owner === owner && other.id !== note.id && other.title === title) {
				return yield* new TitleTaken({ field: "title", message: `You already have a note called ${title}.` });
			}
		}
		const saved = new Note({ ...note, title });
		stored.set(note.id, { ...saved, owner });
		yield* reactivity.invalidate(invalidationKeys([notes.item(note.id), notes.bucket.owner(owner)]));
		return saved;
	});
	function owned(id: number, owner: string) {
		return Option.filter(Option.fromUndefinedOr(stored.get(id)), (note) => note.owner === owner);
	}
	return NoteStore.of({
		add: Effect.fnUntraced(function* (draft) {
			const texts = draft.items.map(({ text }) => text);
			const index = texts.findIndex((text, place) => texts.indexOf(text) < place);
			if (index !== -1) {
				return yield* new ItemRepeated({ index, message: `${texts[index]} is already on this note.` });
			}
			return yield* write({ ...draft, id: stored.size + 1, version: 1 });
		}),
		list: (owner) =>
			recordRead([notes.bucket.owner(owner)], INFERRED).pipe(
				Effect.andThen(Effect.sync(() => [...stored.values()].filter((note) => note.owner === owner).map((note) => new Note(note)))),
			),
		read: (id, owner) =>
			recordRead([notes.item(id)], INFERRED).pipe(Effect.andThen(Effect.sync(() => Option.map(owned(id, owner), (note) => new Note(note))))),
		save: Effect.fnUntraced(function* (note) {
			const current = Option.getOrUndefined(owned(note.id, note.owner));
			if (current?.version !== note.version) {
				return yield* new Conflict({ message: "This note changed on another device. Look at it again before you save." });
			}
			return yield* write({ ...current, ...note, version: note.version + 1 });
		}),
	});
});
