import { Deferred, Effect, Option, Stream } from "effect";
import { SqlClient } from "effect/sql";
import { PostgresTestDatabase } from "@shivaedev/test-sql/server/database.ts";
import { withIsolatedDatabase } from "@shivaedev/test-sql/server/withIsolatedDatabase.ts";
import { answered as answeredWith } from "@shivaedev/test-story/server/answers.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { passes, untilTimer } from "@shivaedev/test-story/server/watchedClock.ts";
import { close, start } from "#test/app-host/lifecycle.ts";
import { emptyHost, type HostState } from "#test/app-host/state.ts";
import { doorVerbs } from "#test/notes-app/doorVerbs.ts";
import {
	hostWithoutCalls,
	hostWithoutDatabase,
	hostWithoutSessions,
	type Members,
	type Modules,
	notesHost,
	type Site,
	UNLISTED_HOSTNAME,
} from "#test/notes-app/host.ts";
import { hostVerbs } from "#test/notes-app/hostVerbs.ts";
import { coachingModule } from "#test/notes-app/journal.ts";
import { migratedNotes } from "#test/notes-app/migrated.ts";
import { type Door, openPage, type Page } from "#test/notes-app/page.ts";
import { personOf } from "#test/notes-app/personOf.ts";
import { phoneVerbs } from "#test/notes-app/phoneVerbs.ts";
import { publishedModule } from "#test/notes-app/published.ts";
import { type Asked, ask, live, type Question } from "#test/notes-app/questions.ts";
import type { Upload } from "#test/notes-app/siteRoutes.ts";
import { siteVerbs } from "#test/notes-app/siteVerbs.ts";
import { stagedVerbs } from "#test/notes-app/stagedVerbs.ts";
import { statisticsModule } from "#test/notes-app/statistics.ts";
import { untilPublicationGivesUp } from "#test/notes-app/untilPublicationGivesUp.ts";
import { upgradeVerbs } from "#test/notes-app/upgradeVerbs.ts";
import { wordsShown } from "#test/notes-app/wordsShown.ts";
import { testDatabase } from "#test/postgres.ts";

export interface NotesApp {
	readonly env: Record<string, string>;
	readonly first: HostState;
	readonly ledger: string[];
	readonly members: Members;
	readonly modules: Modules;
	readonly onSecondHost: Set<string>;
	readonly pages: Map<string, Page>;
	readonly second: HostState;
	site: Site;
	readonly unlisted: Set<string>;
	readonly upload: Upload;
	without: "nothing" | "sessions" | "a database" | "calls";
}

// PostgreSQL announces at most 8,000 bytes at once, so a theme with this name is saved but cannot be announced.
const LONG_THEME = "dark ".repeat(1600);

function answered<A, E, R>(call: Effect.Effect<A, E, R>) {
	return answeredWith(call, wordsShown);
}

const openHosts = Effect.fnUntraced(function* (app: NotesApp) {
	for (const host of app.onSecondHost.size === 0 ? [app.first] : [app.first, app.second]) {
		Object.assign(host.env, app.env);
		host.build = {
			"a database": hostWithoutDatabase(app.members, app.ledger),
			calls: hostWithoutCalls(app.members, app.site),
			nothing: notesHost(app.modules, app.members, app.ledger, {}, app.site),
			sessions: hostWithoutSessions,
		}[app.without];
		yield* start(host);
	}
});

export const notesApp = storyKit({
	after: { configured: openHosts },
	around: (effect) => withIsolatedDatabase(effect, { template: "migrated" }),
	clock: "test",
	*create() {
		const database = yield* PostgresTestDatabase;
		const app: NotesApp = {
			env: {},
			first: { ...(yield* emptyHost), database },
			ledger: [],
			members: { devices: new Map(), lookups: [], roles: new Map(), store: "up" },
			modules: { coaching: coachingModule, published: publishedModule, statistics: statisticsModule },
			onSecondHost: new Set(),
			pages: new Map(),
			second: { ...(yield* emptyHost), database },
			site: {},
			unlisted: new Set(),
			upload: { abandoned: yield* Deferred.make<void>(), started: yield* Deferred.make<void>() },
			without: "nothing",
		};
		yield* Effect.addFinalizer(() => Effect.andThen(close(app.first), close(app.second)).pipe(Effect.orDie));
		return app;
	},
	inspect: ({ ledger, members, pages }) => ({ ledger, members, pages: [...pages.keys()] }),
	layer: migratedNotes,
	name: "notes app",
	runIf: testDatabase,
	stages: ["configured", "open"],
	verbs: (app, story) => {
		const page = Effect.fnUntraced(function* (device: string, door: Door = device.endsWith("phone") ? "phone" : "socket") {
			const key = `${device} by ${door}`;
			const existing = app.pages.get(key);
			if (existing !== undefined) {
				return existing;
			}
			const host = app.onSecondHost.has(device) ? app.second : app.first;
			const url = app.unlisted.has(device) ? host.url.replace("127.0.0.1", UNLISTED_HOSTNAME) : host.url;
			const opened = yield* openPage(url, device === "a visitor" ? undefined : device, door);
			app.pages.set(key, opened);
			return opened;
		});
		function asked(device: string, of: string = personOf(device)): Asked {
			return { of, ...(of === personOf(device) ? {} : { subject: of }) };
		}
		function asking(device: string, question: Question, of?: string, door?: Door) {
			return answered(Effect.flatMap(page(device, door), (opened) => ask(opened, question, asked(device, of))));
		}
		function named(question: Question, of: string | undefined) {
			return of === undefined ? `the ${question}` : `${of}'s ${question}`;
		}
		function savesTheme(device: string, theme: string, door?: Door) {
			return answered(Effect.flatMap(page(device, door), ({ call }) => call((client) => client("theme.save", { theme })).pipe(Effect.as("saved"))));
		}
		return {
			...doorVerbs(app, story.tell),
			...hostVerbs(app, story.tell),
			...phoneVerbs(app.first, story.tell),
			...siteVerbs(app.first, app.upload, story.tell),
			...stagedVerbs(app, story.tell),
			...upgradeVerbs(app.first, story.tell),
			claims: (device: string, account: string, question: Question) => {
				story.tell(`${device} asks for the ${question} with a message that names ${account}'s account`);
				return answered(Effect.flatMap(page(device), (opened) => ask(opened, question, { of: personOf(device), subject: account })));
			},
			countsFromNow: () =>
				Effect.sync(() => {
					app.ledger.length = 0;
					app.members.lookups.length = 0;
				}),
			downloads: (device: string) => {
				story.tell(`${device} downloads their notes`);
				return answered(
					Effect.flatMap(page(device), ({ call }) => call((client) => Stream.runCollect(client("notes.download", undefined)))).pipe(
						Effect.map((texts) => texts.join(", ")),
					),
				);
			},
			ended: (device: string, question: Question, of?: string) =>
				Effect.flatMap(page(device), (opened) => opened.untilEnded(named(question, of), live(opened, question, asked(device, of)))),
			notesRead: () => Effect.sync(() => app.ledger.filter((line) => line.endsWith("were read"))),
			noticed: () => Effect.sync(() => app.ledger.filter((line) => line !== "the app opened")),
			openings: () => Effect.sync(() => app.ledger.filter((line) => line === "the app opened").length),
			opens: (devices: readonly string[], questions: readonly Question[]) => {
				story.tell(`${devices.join(", ")} open ${questions.join(" and ")}`);
				return Effect.forEach(
					devices,
					(device) =>
						Effect.flatMap(page(device), (opened) =>
							Effect.forEach(questions, (question) => opened.watch(named(question, undefined), live(opened, question, asked(device)))),
						),
					{ concurrency: "unbounded", discard: true },
				);
			},
			reads: (device: string, question: Question, of?: string, door?: Door) => {
				story.tell(`${device} asks for ${named(question, of)}${door === undefined ? "" : ` by ${door}`}`);
				return asking(device, question, of, door);
			},
			readsVersion: (door: Door) => {
				story.tell(`a visitor asks for the host's version by ${door}`);
				return answered(
					Effect.flatMap(page("a visitor", door), ({ call }) =>
						call((client) => Stream.runHead(client("platform.hostVersion.watch", undefined))).pipe(Effect.map(Option.getOrElse(() => "no version"))),
					),
				);
			},
			reconnectSpread: (devices: readonly string[]) =>
				Effect.map(
					Effect.forEach(devices, (device) => Effect.flatMap(page(device), ({ reopened }) => reopened), { concurrency: "unbounded" }),
					(moments) => Math.max(...moments) - Math.min(...moments),
				),
			renames: (device: string, title: string, of?: string) => {
				story.tell(`${device} renames ${of ?? "their own account"} to ${title}`);
				return answered(
					Effect.flatMap(page(device), ({ api, run }) =>
						run(api.accounts.rename.run({ title }, of === undefined ? {} : { subject: of })).pipe(Effect.as("renamed")),
					),
				);
			},
			revalidationPasses: () => {
				story.tell("thirty seconds pass and the host checks its sessions again");
				return untilTimer("30 seconds").pipe(
					Effect.andThen(
						Effect.sync(() => {
							app.members.lookups.length = 0;
						}),
					),
					Effect.andThen(passes("30 seconds", Effect.void)),
				);
			},
			roleBecomes: (person: string, role: string) => {
				story.tell(`${person}'s role becomes ${role}`);
				return Effect.sync(() => app.members.roles.set(person, role));
			},
			savesLongTheme: (device: string, meanwhile?: "the database goes away") => {
				story.tell(
					`${device} chooses a theme whose name is too long to announce${meanwhile === undefined ? "" : `, and after the commit ${meanwhile}`}`,
				);
				return untilPublicationGivesUp(
					savesTheme(device, LONG_THEME),
					Effect.sync(() => meanwhile && app.first.proxy?.setReachable(false)),
				);
			},
			savesTheme: (device: string, theme: string, door?: Door) => {
				story.tell(`${device} chooses the theme ${theme}`);
				return savesTheme(device, theme, door);
			},
			sessionLookups: () => Effect.sync(() => [...app.members.lookups]),
			shown: (device: string, question: Question, of?: string) =>
				Effect.flatMap(page(device), (opened) =>
					Effect.andThen(
						opened.sync,
						Effect.sync(() => opened.shown(named(question, of))),
					),
				),
			shownIn: (devices: readonly string[], questions: readonly Question[]) =>
				Effect.map(
					Effect.forEach(devices, (device) =>
						Effect.flatMap(page(device), (opened) =>
							Effect.map(opened.sync, () => questions.map((question) => opened.shown(named(question, undefined)))),
						),
					),
					(seen) => seen.flat(),
				),
			signsIn: (person: string, device: string) => {
				story.tell(`${person} signs in on ${device}`);
				return Effect.sync(() => app.members.devices.set(device, person));
			},
			signsOut: (device: string) => {
				story.tell(`${device} signs out`);
				return Effect.sync(() => app.members.devices.delete(device));
			},
			socketClosed: (device: string) => Effect.flatMap(page(device), ({ closed }) => closed),
			socketsOpened: (device: string) => Effect.map(page(device), ({ sockets }) => sockets.length),
			storeGoesDown: () => {
				story.tell("the session store goes down");
				return Effect.sync(() => {
					app.members.store = "down";
				});
			},
			storeGoesSilent: () => {
				story.tell("the session store no longer answers");
				return Effect.sync(() => {
					app.members.store = "silent";
				});
			},
			themeSaves: () => Effect.sync(() => app.ledger.filter((line) => line.endsWith("saved a theme"))),
			unassigned: (coach: string, client: string) => {
				story.tell(`${coach} stops being ${client}'s coach`);
				return SqlClient.SqlClient.use((sql) => sql`delete from coaching_assignments where coach = ${coach} and client = ${client}`);
			},
			visitConnection: (device: string) => Effect.flatMap(page(device), ({ connection, sync }) => Effect.andThen(sync, Effect.sync(connection))),
			visitTogether: (devices: readonly string[], door: Door) => {
				story.tell(`${devices.join(" and ")} visit at the same moment by ${door}`);
				return Effect.forEach(
					devices,
					(device) => Effect.flatMap(page(device, door), ({ call }) => call((client) => client("visits.read", { together: devices.length > 1 }))),
					{ concurrency: "unbounded" },
				);
			},
			watches: (device: string, question: Question, of?: string) => {
				story.tell(`${device} opens ${named(question, of)}`);
				return Effect.flatMap(page(device), (opened) => opened.watch(named(question, of), live(opened, question, asked(device, of))));
			},
			writes: (device: string, text: string, list = `${personOf(device)}'s list`) => {
				story.tell(`${device} writes the note "${text}" on ${list}`);
				return answered(
					Effect.flatMap(page(device), ({ call }) => call((client) => client("notes.write", { list, text })).pipe(Effect.as("written"))),
				);
			},
			writesJournal: (device: string, note: string, of?: string) => {
				story.tell(`${device} writes "${note}" in ${of ?? "their own"} journal`);
				return answered(
					Effect.flatMap(page(device), ({ api, run }) => run(api.coaching.write.run({ note }, of === undefined ? {} : { subject: of }))),
				);
			},
		};
	},
});
