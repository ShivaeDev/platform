import { Effect, Redacted } from "effect";
import { SqlClient } from "effect/sql";
import { disconnectProxy } from "@shivaedev/test-sql/server/disconnectProxy.ts";
import { databaseOf } from "#test/app-host/state.ts";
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

export const publishedServedByHand = notesApp.trait(
	"configured",
	"the app serves its published module through hand-written handlers",
	({ first, modules }) => {
		modules.published = publishedByHand;
		first.expectBootFailure = true;
	},
);

export const queueDeclaredTwice = notesApp.trait(
	"configured",
	"the published module and the registration of the statistics page both declare the queue notes.digest",
	({ first, modules }) => {
		const queues = [{ name: "notes.digest" }];
		modules.published = { ...publishedModule, queues };
		modules.statistics = { ...statisticsModule, queues };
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
	first.database = { ...database, url: Redacted.make(proxy.url) };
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
			assets: { root: yield* siteFiles(true), spa: true },
			routes: siteRoutes(app.ledger, app.upload, "/old-api"),
		};
	},
);

export const servesPagesUnderApp = notesApp.trait(
	"configured",
	"the app serves pages under /app, with a shell of its own and no prerendered pages, and its calls at /calls beside its old API at /rpc",
	function* (app) {
		app.site = {
			assets: { index: "shell.page", mimeTypes: { page: "text/html" }, prefix: "/app", root: yield* siteFiles(false), spa: true },
			routes: siteRoutes(app.ledger, app.upload, "/rpc"),
			rpcPath: "/calls",
		};
	},
);

export const servesOldApiOnly = notesApp.trait("configured", "the app serves its old API at /rpc and no calls yet", (app) => {
	app.site = { routes: siteRoutes(app.ledger, app.upload, "/rpc") };
	app.without = "calls";
});

export function bodyLimit(bytes: number) {
	return notesApp.trait("configured", `the app takes bodies of ${bytes} bytes at most`, ({ env }) => {
		env.MAX_BODY_SIZE = String(bytes);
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
