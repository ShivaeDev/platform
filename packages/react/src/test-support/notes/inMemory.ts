import { Effect, Layer, Option } from "effect";
import * as Reactivity from "effect/reactivity/Reactivity";
import { invalidationKeys } from "@shivaedev/changes/keys.ts";
import { recordRead } from "@shivaedev/changes/readRecorder.ts";
import { liveServerLayer } from "@shivaedev/contract/live-server/layer.ts";
import { Conflict, NotFound } from "@shivaedev/errors/taxonomy.ts";
import { ItemRepeated, Note, NoteStore, notes, type Owned, TitleTaken } from "#test/notes/Store.ts";

const INFERRED = { inferred: true };

function capitalized(title: string) {
	return `${title.slice(0, 1).toUpperCase()}${title.slice(1)}`;
}

// Notes in the host's memory. Reads and writes name the same keys a SQL repository would, so open screens hear of each write.
const memoryStore = Effect.gen(function* () {
	const reactivity = yield* Reactivity.Reactivity;
	const stored = new Map<number, Owned<Note>>();
	let added = 0;
	function changed({ id, owner }: Owned<Note>) {
		return reactivity.invalidate(invalidationKeys([notes.list, notes.item(id), notes.bucket.owner(owner)]));
	}
	const write = Effect.fnUntraced(function* ({ owner, ...note }: Owned<Note>) {
		const title = capitalized(note.title);
		for (const other of stored.values()) {
			if (other.owner === owner && other.id !== note.id && other.title === title) {
				return yield* new TitleTaken({ field: "title", message: `You already have a note called ${title}.` });
			}
		}
		const saved = new Note({ ...note, title });
		stored.set(note.id, { ...saved, owner });
		yield* changed({ ...saved, owner });
		return saved;
	});
	const present = Effect.fnUntraced(function* (id: number, owner: string) {
		return yield* Option.match(owned(id, owner), {
			onNone: () => Effect.fail(new NotFound({ message: "This note is no longer here." })),
			onSome: Effect.succeed,
		});
	});
	function read(owner: string, matches: (note: Note) => boolean = () => true) {
		return recordRead([notes.bucket.owner(owner)], INFERRED).pipe(
			Effect.andThen(Effect.sync(() => [...stored.values()].filter((note) => note.owner === owner && matches(note)).map((note) => new Note(note)))),
		);
	}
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
			added += 1;
			return yield* write({ ...draft, id: added, pinned: false, version: 1 });
		}),
		everything: Effect.sync(() => [...stored.values()].map((note) => new Note(note))),
		find: (text, owner) => read(owner, ({ title }) => title.toLowerCase().includes(text.toLowerCase())),
		list: (owner) => read(owner),
		pin: Effect.fnUntraced(function* (id, pinned, owner) {
			return yield* Effect.orDie(write({ ...(yield* present(id, owner)), pinned }));
		}),
		read: (id, owner) =>
			recordRead([notes.item(id)], INFERRED).pipe(Effect.andThen(Effect.sync(() => Option.map(owned(id, owner), (note) => new Note(note))))),
		remove: Effect.fnUntraced(function* (id, owner) {
			const note = yield* present(id, owner);
			stored.delete(id);
			yield* changed(note);
			return new Note(note);
		}),
		restore: write,
		save: Effect.fnUntraced(function* (note) {
			const current = Option.getOrUndefined(owned(note.id, note.owner));
			if (current?.version !== note.version) {
				return yield* new Conflict({ message: "This note changed on another device. Look at it again before you save." });
			}
			return yield* write({ ...current, ...note, version: note.version + 1 });
		}),
	});
});

export const notesInMemory = Layer.effect(NoteStore, memoryStore).pipe(Layer.provideMerge(liveServerLayer), Layer.provideMerge(Reactivity.layer));
