import { Effect } from "effect";
import { SqlClient } from "effect/sql";
import { withIsolatedDatabase } from "@shivaedev/test-sql/server/withIsolatedDatabase.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { type Directory, emptyDirectory } from "#test/notes/directory.ts";
import { openHost } from "#test/notes/host.ts";
import { migratedNotes, testDatabase } from "#test/notes/migrated.ts";
import type { Page } from "#test/notes/page.ts";
import { personVerbs } from "#test/notes/personVerbs.ts";
import { serverVerbs } from "#test/notes/serverVerbs.ts";

export type Person = "alice" | "bob" | "erin" | "olivia" | "the visitor";

export interface NotesApp {
	readonly directory: Directory;
	readonly pages: Map<string, Page>;
	readonly readNotes: string[];
	readonly signedIn: Set<string>;
	url: string;
}

export const notesApp = storyKit({
	after: {
		host: (app) =>
			Effect.map(openHost(app), (url) => {
				app.url = url;
			}),
	},
	around: (effect) => withIsolatedDatabase(effect, { template: "migrated" }),
	clock: "test",
	create: (): NotesApp => ({
		directory: emptyDirectory(),
		pages: new Map(),
		readNotes: [],
		signedIn: new Set(["alice", "bob", "erin", "olivia"]),
		url: "",
	}),
	inspect: ({ directory, pages, readNotes }) => ({ directory, pages: [...pages.keys()], readNotes }),
	layer: migratedNotes,
	name: "notes app",
	runIf: testDatabase,
	stages: ["host", "open"],
	verbs: (app, { tell }) => ({
		alice: personVerbs(app, "alice", tell),
		bob: personVerbs(app, "bob", tell),
		erin: personVerbs(app, "erin", tell),
		olivia: personVerbs(app, "olivia", tell),
		theServer: serverVerbs(app, tell),
		theVisitor: personVerbs(app, "the visitor", tell),
	}),
});

export function wrote(owner: Person, text: string) {
	return notesApp.trait("open", `${owner} wrote the note "${text}"`, () =>
		SqlClient.SqlClient.use((sql) => sql`insert into notes (owner, text) values (${owner}, ${text})`),
	);
}

export function mayRead(reader: Person, owner: Person) {
	return notesApp.trait("open", `the team's roster lets ${reader} read ${owner}'s notes`, ({ directory: { guests } }) => {
		guests.set(owner, new Set([...(guests.get(owner) ?? []), reader]));
	});
}

export function isAdmin(person: Person) {
	return notesApp.trait("open", `the team's roster lets ${person} read every note`, ({ directory }) => {
		directory.admins.add(person);
	});
}

export function signedOut(person: Person) {
	return notesApp.trait("host", `${person} has not signed in`, ({ signedIn }) => {
		signedIn.delete(person);
	});
}
