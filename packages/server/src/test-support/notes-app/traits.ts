import { Effect, Redacted, Schema } from "effect";
import { SqlClient } from "effect/sql";
import { defineQueue } from "@shivaedev/jobs/server/definition.ts";
import { fakeHttpService } from "@shivaedev/test-story/server/fakeHttpService.ts";
import { databaseOf } from "#test/app-host/state.ts";
import { disconnectProxy } from "#test/disconnectProxy.ts";
import { forecastModule } from "#test/notes-app/forecast.ts";
import { PUBLIC_URL } from "#test/notes-app/host.ts";
import { coachingWithoutRule } from "#test/notes-app/journal.ts";
import { personOf } from "#test/notes-app/personOf.ts";
import { publishedByFake, publishedByHand, publishedModule } from "#test/notes-app/published.ts";
import { siteFiles } from "#test/notes-app/siteFiles.ts";
import { siteRoutes } from "#test/notes-app/siteRoutes.ts";
import { statisticsModule } from "#test/notes-app/statistics.ts";
import { notesApp } from "#test/notes-app/story.ts";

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
	app.modules.coaching = coachingWithoutRule;
	app.first.expectBootFailure = true;
});

export function forecastAnswers(status: number, body: unknown) {
	return notesApp.trait("configured", `the outside weather service answers ${status}`, function* ({ modules }) {
		const { url } = yield* fakeHttpService({ routes: { today: { path: "/today", reply: () => ({ body, status }) } } });
		modules.forecast = forecastModule(url);
	});
}

export const publishedServedByHand = notesApp.trait(
	"configured",
	"the app serves its published module through hand-written handlers",
	({ first, modules }) => {
		modules.published = publishedByHand;
		first.expectBootFailure = true;
	},
);

const Digest = defineQueue({ name: "notes.digest", schema: Schema.Struct({}) });

export const queueDeclaredTwice = notesApp.trait(
	"configured",
	"the published module and the registration of the statistics page both declare the queue notes.digest",
	({ first, modules }) => {
		const jobs = [Digest.handle(() => Effect.void)];
		const published = { ...publishedModule, jobs };
		const statistics = { ...statisticsModule, jobs };
		Object.assign(modules, { published, statistics });
		first.expectBootFailure = true;
	},
);

export const publishedServedByFake = notesApp.trait("configured", "a test's fake replaces the published module's handlers", ({ modules }) => {
	modules.published = publishedByFake;
});

export const withoutSessions = notesApp.trait("configured", "the app has no sessions", (app) => {
	app.without = "sessions";
});

export const withoutDatabase = notesApp.trait("configured", "the app has no database", (app) => {
	app.without = "a database";
});

export const throughProxy = notesApp.trait("configured", "the app reaches its database over a connection that can break", function* ({ first }) {
	const database = databaseOf(first);
	const proxy = yield* disconnectProxy(Redacted.value(database.url));
	first.proxy = proxy;
	first.env.DATABASE_URL = proxy.url;
});

export function trustsProxy(addresses: string) {
	return notesApp.trait("configured", `the app trusts a proxy at ${addresses}`, ({ env }) => {
		env.TRUSTED_PROXY = addresses;
	});
}

export const servesSite = notesApp.trait(
	"configured",
	`the app serves its pages, an export and its old API at ${PUBLIC_URL}, which notes.example leads to`,
	function* (app) {
		app.env.PUBLIC_URL = PUBLIC_URL;
		app.site = {
			aliasHosts: ["notes.example.", "www.notes.example"],
			assets: { root: yield* siteFiles },
			routes: siteRoutes(app.ledger, "/old-api"),
		};
	},
);

export const servesOldApiOnly = notesApp.trait("configured", "the app serves its old API at /rpc and no calls yet", (app) => {
	app.site = { routes: siteRoutes(app.ledger, "/rpc") };
	app.without = "calls";
});

export function bodyLimit(bytes: number) {
	return notesApp.trait("configured", `the app takes bodies of ${bytes} bytes at most`, (app) => {
		app.site = { ...app.site, maxBodySize: bytes };
	});
}

export function clientIpHeader(name: string) {
	return notesApp.trait("configured", `the app's proxy names the visitor in ${name}`, ({ env }) => {
		env.AUTH_CLIENT_IP_HEADER = name;
	});
}

export const onEveryAddress = notesApp.trait("configured", "the app listens on every address of its machine", ({ env }) => {
	env.HOST = "0.0.0.0";
});

export function wrote(person: string, text: string) {
	return notesApp.trait("open", `${person} wrote the note "${text}"`, () =>
		SqlClient.SqlClient.use((sql) =>
			sql`insert into lists (id, owner) values (${`${person}'s list`}, ${person}) on conflict do nothing`.pipe(
				Effect.andThen(sql`insert into notes (id, list_id, text) values (${`${person}'s list/${text}`}, ${`${person}'s list`}, ${text})`),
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
