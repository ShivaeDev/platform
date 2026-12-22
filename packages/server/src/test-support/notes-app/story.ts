import { Cause, Effect, Option, Stream } from "effect";
import { SqlClient } from "effect/sql";
import { PostgresTestDatabase } from "@shivaedev/test-sql/server/database.ts";
import { withIsolatedDatabase } from "@shivaedev/test-sql/server/withIsolatedDatabase.ts";
import { answered, errorWords } from "@shivaedev/test-story/server/answers.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { passes, untilTimer } from "@shivaedev/test-story/server/watchedClock.ts";
import { close, start } from "#test/app-host/lifecycle.ts";
import { emptyHost, type HostState } from "#test/app-host/state.ts";
import { hostWithoutSessions, type Members, notesHost, UNLISTED_HOSTNAME } from "#test/notes-app/host.ts";
import { coachingModule, coachingWithoutRule } from "#test/notes-app/journal.ts";
import { migratedNotes } from "#test/notes-app/migrated.ts";
import { type Door, openPage, type Page } from "#test/notes-app/page.ts";
import { phoneVerbs } from "#test/notes-app/phoneVerbs.ts";
import { type Asked, ask, live, type Question } from "#test/notes-app/questions.ts";
import { upgradeVerbs } from "#test/notes-app/upgradeVerbs.ts";
import { testDatabase } from "#test/postgres.ts";

export interface NotesApp {
	coaching: typeof coachingModule | typeof coachingWithoutRule;
	readonly env: Record<string, string>;
	readonly first: HostState;
	readonly ledger: string[];
	readonly members: Members;
	readonly onSecondHost: Set<string>;
	readonly pages: Map<string, Page>;
	readonly second: HostState;
	readonly unlisted: Set<string>;
	withoutSessions: boolean;
}

// A device is a person, or one of a person's devices such as "alice's phone".
function personOf(device: string) {
	return device.split("'")[0] ?? device;
}

const openHosts = Effect.fnUntraced(function* (app: NotesApp) {
	for (const host of app.onSecondHost.size === 0 ? [app.first] : [app.first, app.second]) {
		Object.assign(host.env, app.env);
		host.build = app.withoutSessions ? hostWithoutSessions : notesHost(app.coaching, app.members, app.ledger);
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
			coaching: coachingModule,
			env: {},
			first: { ...(yield* emptyHost), database },
			ledger: [],
			members: { devices: new Map(), lookups: [], roles: new Map(), store: "up" },
			onSecondHost: new Set(),
			pages: new Map(),
			second: { ...(yield* emptyHost), database },
			unlisted: new Set(),
			withoutSessions: false,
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
		return {
			...phoneVerbs(app.first, story.tell),
			...upgradeVerbs(app.first, story.tell),
			claims: (device: string, account: string, question: Question) => {
				story.tell(`${device} asks for the ${question} with a message that names ${account}'s account`);
				return answered(Effect.flatMap(page(device), (opened) => ask(opened, question, { of: personOf(device), subject: account })));
			},
			ended: (device: string, question: Question, of?: string) =>
				Effect.flatMap(page(device), (opened) => opened.untilEnded(named(question, of), live(opened, question, asked(device, of)))),
			notesRead: () => Effect.sync(() => app.ledger.filter((line) => line.endsWith("were read"))),
			noticed: () => Effect.sync(() => app.ledger.filter((line) => line !== "the app opened")),
			openings: () => Effect.sync(() => app.ledger.filter((line) => line === "the app opened").length),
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
			savesTheme: (device: string, theme: string, door?: Door) => {
				story.tell(`${device} chooses the theme ${theme}`);
				return answered(Effect.flatMap(page(device, door), ({ call }) => call((client) => client("theme.save", { theme })).pipe(Effect.as("saved"))));
			},
			sessionLookups: () => Effect.sync(() => [...app.members.lookups]),
			shown: (device: string, question: Question, of?: string) =>
				Effect.flatMap(page(device), (opened) =>
					Effect.andThen(
						opened.sync,
						Effect.sync(() => opened.shown(named(question, of))),
					),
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
			startup: () =>
				Effect.sync(() => {
					const failure = Option.flatMap(Option.fromUndefinedOr(app.first.bootFailure), Cause.findErrorOption);
					return Option.match(failure, { onNone: () => "started", onSome: (error) => (error instanceof Error ? error.message : errorWords(error)) });
				}),
			storeGoesDown: () => {
				story.tell("the session store goes down");
				return Effect.sync(() => {
					app.members.store = "down";
				});
			},
			unassigned: (coach: string, client: string) => {
				story.tell(`${coach} stops being ${client}'s coach`);
				return SqlClient.SqlClient.use((sql) => sql`delete from coaching_assignments where coach = ${coach} and client = ${client}`);
			},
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

export function signedIn(...devices: readonly string[]) {
	return notesApp.trait("configured", `${devices.join(" and ")} signed in`, ({ members }) => {
		for (const device of devices) {
			members.devices.set(device, personOf(device));
		}
	});
}

export function hasRole(person: string, role: string) {
	return notesApp.trait("configured", `${person} has the role ${role}`, ({ members }) => {
		members.roles.set(person, role);
	});
}

export function onSecondHost(...devices: readonly string[]) {
	return notesApp.trait("configured", `${devices.join(" and ")} reached a second host of the app`, (app) => {
		for (const device of devices) {
			app.onSecondHost.add(device);
		}
	});
}

export function onUnlistedAddress(device: string) {
	return notesApp.trait("configured", `${device} opened the app at an address its session policy does not list`, ({ unlisted }) => {
		unlisted.add(device);
	});
}

export const ruleForgotten = notesApp.trait("configured", "the app registers its coaching module without the delegation rule", (app) => {
	app.coaching = coachingWithoutRule;
	app.first.expectBootFailure = true;
});

export const withoutSessions = notesApp.trait("configured", "the app has no sessions", (app) => {
	app.withoutSessions = true;
});

export const behindProxy = notesApp.trait("configured", "the app trusts the proxy in front of it", ({ env }) => {
	env.TRUSTED_PROXY = "127.0.0.1";
});

export function wrote(person: string, text: string) {
	return notesApp.trait("open", `${person} wrote the note "${text}"`, () =>
		SqlClient.SqlClient.use((sql) =>
			sql`insert into lists (id, owner) values (${`${person}'s list`}, ${person}) on conflict do nothing`.pipe(
				Effect.andThen(sql`insert into notes (id, "listId", text) values (${`${person}'s list/${text}`}, ${`${person}'s list`}, ${text})`),
			),
		),
	);
}

export function keptJournal(person: string, note: string, diary = "") {
	return notesApp.trait("open", `${person}'s journal says "${note}"${diary === "" ? "" : ` and their diary "${diary}"`}`, () =>
		SqlClient.SqlClient.use((sql) => sql`insert into coaching_notes (client, note, diary) values (${person}, ${note}, ${diary})`),
	);
}

export function coaches(coach: string, client: string) {
	return notesApp.trait("open", `${coach} is ${client}'s coach`, () =>
		SqlClient.SqlClient.use((sql) => sql`insert into coaching_assignments (coach, client) values (${coach}, ${client})`),
	);
}
