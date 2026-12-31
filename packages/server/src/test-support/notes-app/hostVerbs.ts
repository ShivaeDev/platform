import { subscribe, unsubscribe } from "node:diagnostics_channel";
import { Effect, Schema } from "effect";
import { defineQueue } from "@shivaedev/jobs/server/definition.ts";
import { asks } from "#test/app-host/asks.ts";
import { readouts } from "#test/app-host/readouts.ts";
import { attempt, type HostState, runningOf, start, stop } from "#test/app-host/state.ts";
import { notesHost, PUBLIC_URL, releasedHost, type Site } from "#test/notes-app/host.ts";
import { publishedByHand, publishedModule } from "#test/notes-app/published.ts";
import { releases } from "#test/notes-app/releases.ts";
import { settingsFor } from "#test/notes-app/settingsFor.ts";
import { stagedHost } from "#test/notes-app/stagedHost.ts";
import { statisticsModule } from "#test/notes-app/statistics.ts";
import type { NotesApp } from "#test/notes-app/story.ts";

// Node announces every server that starts to listen, so the ledger learns when the host opens a port that nobody knows beforehand.
const LISTENS = "tracing:net.server.listen:asyncEnd";

const jobs = [defineQueue({ name: "notes.digest", schema: Schema.Struct({}) }).handle(() => Effect.void)];

// Registrations with which an app does not start.
const MISTAKES = {
	"hand-written handlers for the published module": { published: publishedByHand },
	"the queue notes.digest twice": { published: { ...publishedModule, jobs }, statistics: { ...statisticsModule, jobs } },
};

export function hostVerbs(app: NotesApp, tell: (line: string) => void) {
	function database(line: string, change: (proxy: NonNullable<NotesApp["proxy"]>) => void) {
		tell(line);
		return Effect.sync(() => {
			if (app.proxy === undefined) {
				throw new Error("Give the app the trait throughProxy first");
			}
			change(app.proxy);
		});
	}
	function noted(ending: string) {
		return Effect.sync(() => app.ledger.filter((line) => line.endsWith(ending)));
	}
	const second = Effect.fnUntraced(function* (build: HostState["build"], env: Readonly<Record<string, string>> = {}) {
		yield* stop(app.second);
		app.second.build = build;
		app.second.env = { ...settingsFor(app.database), ...env };
		return yield* attempt(app.second);
	});
	function startsWith(env: Readonly<Record<string, string>>, site?: Site) {
		tell(`a second host starts with ${JSON.stringify({ ...env, ...site })}`);
		return Effect.map(second(notesHost(app.modules, app.members, app.ledger, site), env), (answer) =>
			answer === "started" ? `listens on ${runningOf(app.second).address}` : answer,
		);
	}
	const staged = readouts(app.second);
	return {
		countsFromNow: () =>
			Effect.sync(() => {
				app.ledger.length = 0;
				app.members.lookups.length = 0;
			}),
		databaseComesBack: () =>
			database("the database can be reached and answers again", (proxy) => {
				proxy.setResponsive(true);
				proxy.setReachable(true);
			}),
		databaseGoesAway: () => database("the database can no longer be reached", (proxy) => proxy.setReachable(false)),
		databaseGoesSilent: () => database("the database keeps its connections open and answers nothing", (proxy) => proxy.setResponsive(false)),
		notesRead: () => noted("were read"),
		noticed: () => Effect.sync(() => app.ledger.filter((line) => line !== "the app opened")),
		openings: () => Effect.map(noted("the app opened"), ({ length }) => length),
		releases: (release: keyof typeof releases) => {
			tell(`the ${release} release migrates the database, writing a note into alice's list as it does, and then starts a second host`);
			return second(releasedHost(app.modules, app.members, app.ledger, releases[release]));
		},
		restarts: () => {
			tell("the host stops and a new one starts at the same address");
			return Effect.suspend(() => {
				app.first.env.PORT = new URL(app.first.url).port;
				return Effect.andThen(stop(app.first), start(app.first));
			});
		},
		sessionLookups: () => Effect.sync(() => [...app.members.lookups]),
		stagedAnswers: () => Effect.map(asks(app.second.url, "/about"), ({ body }) => body),
		stagedCloses: () => {
			tell("the second host closes");
			return stop(app.second);
		},
		stagedLeaks: staged.leaks,
		stagedLogs: staged.logs,
		stagedStarts: (workspace: string, migration: "applied" | "missing" = "applied") => {
			tell(`a second host starts with the workspace "${workspace}" and a migration that is ${migration}`);
			function opened() {
				app.ledger.push("port opened");
			}
			return Effect.acquireUseRelease(
				Effect.sync(() => subscribe(LISTENS, opened)),
				() => second(stagedHost(app, migration), { "WORKSPACE": workspace }),
				() => Effect.sync(() => unsubscribe(LISTENS, opened)),
			);
		},
		startsRegistering: (mistake: keyof typeof MISTAKES) => {
			tell(`a second host starts whose app registers ${mistake}`);
			return second(notesHost({ ...app.modules, ...MISTAKES[mistake] }, app.members, app.ledger));
		},
		startsWith,
		startsWithAlias: (alias: string) => startsWith({ "PUBLIC_URL": PUBLIC_URL }, { aliasHosts: [alias] }),
		stops: () => {
			tell("the app stops");
			return stop(app.first);
		},
		themeSaves: () => noted("saved a theme"),
	};
}
