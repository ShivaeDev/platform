import { Effect } from "effect";
import type { Person } from "#test/notes/people.ts";
import type { Note } from "#test/notes/Store.ts";
import { notesApp } from "#test/notes/story.ts";

type NewNote = Pick<Note, "text" | "title">;

export function note(title: string, text = ""): NewNote {
	return { text, title };
}

export function has(owner: Person, ...given: readonly NewNote[]) {
	return notesApp.trait("server", `${owner} has the notes ${given.map(({ title }) => JSON.stringify(title)).join(", ")}`, ({ host }) =>
		Effect.forEach(given, (content) => host.store.add({ ...content, items: [], notebook: "Home", owner }), { discard: true }),
	);
}

// As a browser does for a visitor who blocks site data: reading the storage itself throws.
export function blocksStorage(person: Person) {
	return notesApp.trait("browser", `${person}'s browser blocks storage`, () =>
		Effect.asVoid(
			Effect.acquireRelease(
				Effect.sync(() => {
					const storage = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
					Object.defineProperty(globalThis, "localStorage", {
						configurable: true,
						get: () => {
							throw new DOMException("The operation is insecure.", "SecurityError");
						},
					});
					return storage;
				}),
				(storage) => Effect.sync(() => storage && Object.defineProperty(globalThis, "localStorage", storage)),
			),
		),
	);
}

export function opens(person: Person, path: string) {
	return notesApp.trait("screen", `${person} is signed in and has ${path} open`, function* ({ browserOf }) {
		const browser = yield* browserOf(person);
		yield* browser.signIn(person);
		yield* browser.open(path);
	});
}
