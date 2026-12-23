import { Effect } from "effect";
import { SqlClient } from "effect/sql";
import { withIsolatedDatabase } from "@shivaedev/test-sql/server/withIsolatedDatabase.ts";
import type { forwardingProxy } from "@shivaedev/test-story/server/forwardingProxy.ts";
import { type LogRecorder, logRecorder } from "@shivaedev/test-story/server/logRecorder.ts";
import { type SpanRecorder, spanRecorder } from "@shivaedev/test-story/server/spanRecorder.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { bundleVerbs } from "#test/notes/bundleVerbs.ts";
import { type Directory, emptyDirectory } from "#test/notes/directory.ts";
import { openHost } from "#test/notes/host.ts";
import { migratedNotes, testDatabase } from "#test/notes/migrated.ts";
import { oldPageVerbs } from "#test/notes/oldPageVerbs.ts";
import type { Page } from "#test/notes/page.ts";
import { personVerbs } from "#test/notes/personVerbs.ts";
import { Readings } from "#test/notes/Readings.ts";
import { serverVerbs } from "#test/notes/serverVerbs.ts";
import type { TroubleState } from "#test/trips/Trouble.ts";

export type Person = "alice" | "bob" | "erin" | "olivia" | "the visitor";

type Network = Effect.Success<ReturnType<typeof forwardingProxy>>;

export interface NotesApp {
	readonly directory: Directory;
	readonly logs: LogRecorder;
	readonly network: Map<string, Network>;
	readonly pages: Map<string, Page>;
	readonly readings: Readings["Service"];
	readonly reports: string[];
	readonly signedIn: Set<string>;
	readonly spans: SpanRecorder;
	readonly trouble: TroubleState;
	url: string;
}

const newApp = Effect.gen(function* () {
	const app: NotesApp = {
		directory: emptyDirectory(),
		logs: yield* logRecorder,
		network: new Map(),
		pages: new Map(),
		readings: yield* Readings.make,
		reports: [],
		signedIn: new Set(["alice", "bob", "erin", "olivia"]),
		spans: yield* spanRecorder,
		trouble: { kind: "none" },
		url: "",
	};
	return app;
});

export const notesApp = storyKit({
	after: {
		host: (app) =>
			Effect.map(openHost(app), (url) => {
				app.url = url;
			}),
	},
	around: (effect) => withIsolatedDatabase(effect, { template: "migrated" }),
	clock: "test",
	create: () => newApp,
	inspect: ({ directory, pages, readings: { read } }) => ({ directory, pages: [...pages.keys()], read }),
	layer: migratedNotes,
	name: "notes app",
	runIf: testDatabase,
	stages: ["host", "open"],
	verbs: (app, { tell }) => ({
		aBundledPage: bundleVerbs(app, tell),
		alice: personVerbs(app, "alice", tell),
		bob: personVerbs(app, "bob", tell),
		bobsOldPage: oldPageVerbs(app, "bob", tell),
		erin: personVerbs(app, "erin", tell),
		olivia: personVerbs(app, "olivia", tell),
		theServer: serverVerbs(app, tell),
		theVisitor: personVerbs(app, "the visitor", tell),
	}),
});

export function wrote(owner: Person, text: string, { day = 1, list = "home" } = {}) {
	return notesApp.trait("open", `${owner} wrote the note "${text}" on the list ${list} for day ${day}`, () =>
		SqlClient.SqlClient.use((sql) => sql`insert into notes (owner, list, day, text) values (${owner}, ${list}, ${day}, ${text})`),
	);
}

export function joined(person: Person, list: string) {
	return notesApp.trait("open", `${person} has joined the list ${list}`, () =>
		SqlClient.SqlClient.use((sql) => sql`insert into memberships (person, list) values (${person}, ${list})`),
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
