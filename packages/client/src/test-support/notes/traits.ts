import { Effect } from "effect";
import type { Theme } from "#adapters/themeStorage.ts";
import type { AppParts } from "#test/notes/appParts.ts";
import type { Person } from "#test/notes/people.ts";
import type { Note, StoreCall } from "#test/notes/Store.ts";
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

export function visits(person: Person, path: string) {
	return notesApp.trait("screen", `${person} is signed out and opens ${path}`, function* ({ browserOf }) {
		yield* (yield* browserOf(person)).open(path);
	});
}

export function coaches(coach: Person, ...clients: readonly Person[]) {
	return notesApp.trait("server", `${coach} coaches ${clients.join(" and ")}`, ({ host }) => Effect.sync(() => host.people.coaches(coach, clients)));
}

export function isAdmin(person: Person) {
	return notesApp.trait("server", `${person} is an admin`, ({ host }) => Effect.sync(() => host.people.makesAdmin(person, true)));
}

export function opensTheInstalledApp(person: Person) {
	return notesApp.trait("screen", `${person} opens the app installed on their phone`, function* ({ installs }) {
		yield* (yield* installs(person)).open("/");
	});
}

export function isDownFor(call: StoreCall) {
	return notesApp.trait("server", `the server does not answer ${call}`, ({ host }) => host.faults.breaks(call));
}

export function appHas(part: Parameters<AppParts["own"]["add"]>[0]) {
	return notesApp.trait("server", `the app has ${part} of its own`, ({ parts }) => Effect.sync(() => parts.own.add(part)));
}

export function appNamesTheTheme(theme: Theme) {
	return notesApp.trait("server", `the app's index.html says data-theme="${theme}"`, ({ parts }) =>
		Effect.sync(() => {
			parts.theme = theme;
		}),
	);
}

export function appHasBroken(part: Parameters<AppParts["broken"]["add"]>[0]) {
	return notesApp.trait("server", `the app's ${part} is broken`, ({ parts }) => Effect.sync(() => parts.broken.add(part)));
}
