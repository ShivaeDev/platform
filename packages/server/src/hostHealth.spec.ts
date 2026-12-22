import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { notesApp } from "#test/notes-app/story.ts";
import { servesSite, signedIn, throughProxy } from "#test/notes-app/traits.ts";

notesApp.it(
	"the health tells a monitor whether the database answers within two seconds, names no reason and looks up no session",
	[signedIn("alice"), servesSite, throughProxy],
	function* ({ asksFor, asksWhileDatabaseStalls, databaseComesBack, databaseGoesAway, databaseGoesSilent, sessionLookups }) {
		const well = { body: "", cached: "no-store", contentType: undefined, status: 200 };
		const unwell = {
			body: JSON.stringify({ status: 503, title: "Service Unavailable", type: "about:blank" }),
			cached: "no-store",
			contentType: "application/problem+json",
			status: 503,
		};
		const monitor = { headers: { cookie: "session=alice" } };

		yield* outcomes([["the health", () => asksFor("/health", monitor), well]]);
		yield* databaseGoesSilent();
		yield* outcomes([["the health when the database answers nothing", () => asksWhileDatabaseStalls("/health", monitor), unwell]]);
		yield* databaseGoesAway();
		yield* outcomes([["the health without a database", () => asksFor("/health", monitor), unwell]]);
		yield* databaseComesBack();
		yield* outcomes([
			["the health once the database is back", () => asksFor("/health", monitor), well],
			["the session lookups", () => sessionLookups(), []],
		]);
	},
);
