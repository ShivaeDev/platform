import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { APP_PAGE } from "#test/notes-app/siteFiles.ts";
import { notesApp } from "#test/notes-app/story.ts";
import { servesSite, trustsProxy } from "#test/notes-app/traits.ts";

const alias = { host: "notes.example" };
const app = { body: APP_PAGE, location: undefined, status: 200 };
const page = { accept: "text/html" };
const toNotes = { body: "", location: "https://www.notes.example/notes?tab=open&page=2", status: 308 };

notesApp.it(
	"whoever opens the app at its alias, however they spell it, is led to the same page at its public address and never to another site, and the app's own addresses stay",
	[servesSite],
	function* ({ asksFor }) {
		const elsewhere = { location: expect.stringMatching(/^https:\/\/www\.notes\.example\//u), status: 308 };
		yield* outcomes([
			["a page", () => asksFor("/notes?tab=open&page=2", { headers: { ...page, ...alias } }), toNotes],
			["a post", () => asksFor("/notes?tab=open&page=2", { headers: alias, method: "POST" }), toNotes],
			["with a port and capitals", () => asksFor("/notes?tab=open&page=2", { headers: { ...page, host: "NOTES.example:443" } }), toNotes],
			["with a trailing dot", () => asksFor("/notes?tab=open&page=2", { headers: { ...page, host: "notes.example." } }), toNotes],
			["another site in the path", () => asksFor("//elsewhere.example/notes", { headers: alias }), elsewhere],
			["another site behind a backslash", () => asksFor("/\\elsewhere.example/notes", { headers: alias }), elsewhere],
			["the public address", () => asksFor("/notes", { headers: { ...page, host: "www.notes.example" } }), app],
			["an address nobody declared", () => asksFor("/notes", { headers: { ...page, host: "127.0.0.1" } }), app],
		]);
	},
);

notesApp.it(
	"the alias itself answers the files phones and password managers read under /.well-known/, and says when one is missing",
	[servesSite],
	function* ({ asksFor }) {
		const headers = { ...page, ...alias };
		yield* outcomes([
			[
				"served by a route",
				() => asksFor("/.well-known/assetlinks.json", { headers }),
				{ body: "the statements of the Android app", location: undefined, status: 200 },
			],
			[
				"served as a file",
				() => asksFor("/.well-known/apple-app-site-association", { headers }),
				{ body: '{"applinks":{"details":[]}}', location: undefined, status: 200 },
			],
			["a missing file", () => asksFor("/.well-known/change-password", { headers }), { location: undefined, status: 404 }],
			["a page behind that path", () => asksFor("/.well-known/../notes?tab=open&page=2", { headers }), toNotes],
		]);
	},
);

notesApp.it(
	"through the trusted proxy, the first address it forwards decides whether the visitor is led on",
	[servesSite, trustsProxy("127.0.0.1")],
	function* ({ asksFor }) {
		yield* outcomes([
			[
				"the alias first",
				() =>
					asksFor("/notes?tab=open&page=2", {
						headers: { ...page, host: "internal.example", "x-forwarded-host": "notes.example, internal.example" },
					}),
				toNotes,
			],
			[
				"the public address first",
				() => asksFor("/notes", { headers: { ...page, host: "internal.example", "x-forwarded-host": "www.notes.example, notes.example" } }),
				app,
			],
		]);
	},
);

notesApp.it(
	"an address forwarded by somebody else changes nothing, and an alias that is not a plain host name stops the start and is named",
	[servesSite, trustsProxy("127.0.0.2")],
	function* ({ asksFor, startsWithAlias }) {
		yield* outcomes([
			[
				"the public address claimed at the alias",
				() => asksFor("/notes?tab=open&page=2", { headers: { ...page, ...alias, "x-forwarded-host": "www.notes.example" } }),
				toNotes,
			],
			[
				"the alias claimed at the public address",
				() => asksFor("/notes", { headers: { ...page, host: "www.notes.example", "x-forwarded-host": "notes.example" } }),
				app,
			],
			["an alias with https", () => startsWithAlias("https://notes.example"), expect.stringContaining('"https://notes.example"')],
			["an alias with a port", () => startsWithAlias("notes.example:8443"), expect.stringContaining('"notes.example:8443"')],
			["an alias with a path", () => startsWithAlias("notes.example/notes"), expect.stringContaining('"notes.example/notes"')],
		]);
	},
);
