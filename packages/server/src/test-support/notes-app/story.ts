import { Effect } from "effect";
import { PostgresTestDatabase, type PostgresTestDatabaseService } from "@shivaedev/test-sql/server/database.ts";
import { withIsolatedDatabase } from "@shivaedev/test-sql/server/withIsolatedDatabase.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { readouts } from "#test/app-host/readouts.ts";
import { type HostState, newHost, start } from "#test/app-host/state.ts";
import type { disconnectProxy } from "#test/disconnectProxy.ts";
import { forecastModule } from "#test/notes-app/forecast.ts";
import {
	hostWithoutCalls,
	hostWithoutDatabase,
	hostWithoutSessions,
	type Members,
	type Modules,
	notesHost,
	type Site,
} from "#test/notes-app/host.ts";
import { hostVerbs } from "#test/notes-app/hostVerbs.ts";
import { coachingModule } from "#test/notes-app/journal.ts";
import { migratedNotes } from "#test/notes-app/migrated.ts";
import type { Page } from "#test/notes-app/page.ts";
import { pageVerbs } from "#test/notes-app/pageVerbs.ts";
import { publishedModule } from "#test/notes-app/published.ts";
import { requestVerbs } from "#test/notes-app/requestVerbs.ts";
import { settingsFor } from "#test/notes-app/settingsFor.ts";
import { statisticsModule } from "#test/notes-app/statistics.ts";
import { testDatabase } from "#test/postgres.ts";

export interface NotesApp {
	readonly database: PostgresTestDatabaseService;
	readonly env: Record<string, string>;
	readonly first: HostState;
	readonly ledger: string[];
	readonly members: Members;
	readonly modules: Modules;
	readonly onSecondHost: Set<string>;
	readonly pages: Map<string, Page>;
	proxy?: Effect.Success<ReturnType<typeof disconnectProxy>>;
	readonly second: HostState;
	site: Site;
	readonly unlisted: Set<string>;
	without: "nothing" | "sessions" | "a database" | "calls";
}

// Nothing listens on this port, so the forecast is away until a story gives the app one.
const NOWHERE = "http://127.0.0.1:1";

const openHosts = Effect.fnUntraced(function* (app: NotesApp) {
	const build = {
		"a database": hostWithoutDatabase(app.members),
		calls: hostWithoutCalls(app.site),
		nothing: notesHost(app.modules, app.members, app.ledger, app.site),
		sessions: hostWithoutSessions,
	}[app.without];
	for (const host of app.onSecondHost.size === 0 ? [app.first] : [app.first, app.second]) {
		Object.assign(host.env, app.env);
		host.build = build;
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
			database,
			env: {},
			first: yield* newHost(hostWithoutSessions, settingsFor(database)),
			ledger: [],
			members: { devices: new Map(), lookups: [], roles: new Map() },
			modules: { coaching: coachingModule, forecast: forecastModule(NOWHERE), published: publishedModule, statistics: statisticsModule },
			onSecondHost: new Set(),
			pages: new Map(),
			second: yield* newHost(hostWithoutSessions, settingsFor(database)),
			site: {},
			unlisted: new Set(),
			without: "nothing",
		};
		return app;
	},
	inspect: ({ ledger, members, pages }) => ({ ledger, members, pages: [...pages.keys()] }),
	layer: migratedNotes,
	name: "notes app",
	runIf: testDatabase,
	stages: ["configured", "open"],
	verbs: (app, { tell }) => ({
		...readouts(app.first),
		...hostVerbs(app, tell),
		...pageVerbs(app, tell),
		...requestVerbs(app.first, tell),
	}),
});
