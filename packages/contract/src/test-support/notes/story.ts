import { Effect } from "effect";
import { SqlClient } from "effect/sql";
import { postgresTestUrl } from "@shivaedev/test-sql/server/adapters/postgresTestUrl.ts";
import { makePostgresTestLayer } from "@shivaedev/test-sql/server/postgres.ts";
import { withIsolatedDatabase } from "@shivaedev/test-sql/server/withIsolatedDatabase.ts";
import { type SpanRecorder, spanRecorder } from "@shivaedev/test-story/server/spanRecorder.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { type Backstage, make } from "#test/notes/Backstage.ts";
import { bundleVerbs } from "#test/notes/bundleVerbs.ts";
import { hostOf, type NotesHost, openHost } from "#test/notes/host.ts";
import { type Computer, openComputer } from "#test/notes/openComputer.ts";
import { openOldPage } from "#test/notes/openOldPage.ts";
import { openPage } from "#test/notes/openPage.ts";
import { serverVerbs } from "#test/notes/serverVerbs.ts";
import { migrations } from "#test/notes/tables.ts";
import { told } from "#test/told.ts";

type Person = "alice" | "bob" | "erin" | "olivia" | "the visitor";

export interface NotesApp {
	readonly backstage: Backstage["Service"];
	readonly computers: Computer[];
	host?: NotesHost;
	opened?: Effect.Success<ReturnType<typeof openPages>>;
	readonly reports: string[];
	readonly signedIn: Set<string>;
	readonly spans: SpanRecorder;
}

const openPages = Effect.fnUntraced(function* (app: NotesApp) {
	const url = hostOf(app).baseUrl;
	const alices = yield* openComputer(app, url, "alice");
	const pages = {
		alice: yield* openPage(app, alices, "alice"),
		aliceOverHttp: yield* openPage(app, alices, "alice", "post"),
		bob: yield* openPage(app, yield* openComputer(app, url, "bob"), "bob"),
		bobsOldPage: yield* openOldPage(yield* openComputer(app, url, "bob")),
		erin: yield* openPage(app, yield* openComputer(app, url, "erin"), "erin"),
		olivia: yield* openPage(app, yield* openComputer(app, url, "olivia"), "olivia"),
		theVisitor: yield* openPage(app, yield* openComputer(app, url, "the visitor"), "the visitor"),
	};
	return { alices, pages };
});

function pagesOf({ opened }: NotesApp) {
	if (opened === undefined) {
		throw new Error("No page is open yet");
	}
	return opened;
}

const testDatabase = postgresTestUrl("PLATFORM_SQL_TEST_DATABASE_URL");

export const notesApp = storyKit({
	after: {
		host: (app: NotesApp) =>
			Effect.gen(function* () {
				app.host = yield* openHost(app);
				app.opened = yield* openPages(app);
			}),
	},
	around: (effect) => withIsolatedDatabase(effect, { template: "migrated" }),
	clock: "test",
	*create() {
		const app: NotesApp = {
			backstage: yield* make,
			computers: [],
			reports: [],
			signedIn: new Set(["alice", "bob", "erin", "olivia"]),
			spans: yield* spanRecorder,
		};
		return app;
	},
	inspect: ({ backstage: { admins, faults, guests, read } }) => ({ admins, faults, guests, read }),
	layer: makePostgresTestLayer({ migrations: { ...migrations, lockTimeout: "5 seconds" }, url: testDatabase.url }),
	name: "notes app",
	runIf: testDatabase,
	stages: ["host", "open"],
	verbs: (app, { tell }) => {
		const { alices, pages } = pagesOf(app);
		return {
			aBundledPage: told("a page in an app bundle", bundleVerbs(hostOf(app).baseUrl), tell),
			alice: told("alice", pages.alice, tell),
			aliceOverHttp: told("alice, over plain HTTP,", pages.aliceOverHttp, tell),
			bob: told("bob", pages.bob, tell),
			bobSignsInAtAlicesComputer: Effect.fnUntraced(function* () {
				tell("bob signs in at alice's computer, where her page is still open");
				alices.signsIn("bob");
				const page = yield* openPage(app, alices, "bob");
				yield* page.signsIn();
				return told("bob, at alice's computer,", page, tell);
			}),
			bobsOldPage: told("bob's page from before the deploy", pages.bobsOldPage, tell),
			erin: told("erin", pages.erin, tell),
			olivia: told("olivia", pages.olivia, tell),
			theServer: told("the server", serverVerbs(app), tell),
			theVisitor: told("the visitor", pages.theVisitor, tell),
		};
	},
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
	return notesApp.trait("open", `the team's roster lets ${reader} read ${owner}'s notes`, ({ backstage: { guests } }) => {
		guests.set(owner, new Set([...(guests.get(owner) ?? []), reader]));
	});
}

export function isAdmin(person: Person) {
	return notesApp.trait("open", `the team's roster lets ${person} read every note`, ({ backstage }) => {
		backstage.admins.add(person);
	});
}

export function signedOut(person: Person) {
	return notesApp.trait("host", `${person} has not signed in`, ({ signedIn }) => {
		signedIn.delete(person);
	});
}
