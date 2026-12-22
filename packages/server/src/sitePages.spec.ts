import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { notesApp } from "#test/notes-app/story.ts";
import { servesPagesUnderApp, servesSite, signedIn } from "#test/notes-app/traits.ts";

const page = { accept: "text/html" };
const UNFRAMED = ["DENY", "frame-ancestors 'none'"];
const APP = { body: "the app", cached: "no-store", frames: UNFRAMED, status: 200 };
const FOREVER = { cached: "public, max-age=31536000, immutable", frames: [], status: 200 };
const WELCOME = { body: "welcome to the notes", cached: "private, no-cache", frames: UNFRAMED, status: 200, varies: "Cookie" };

notesApp.it(
	"a new release shows at once: pages are asked for again and never framed by another site, and only files named after their content are kept forever",
	[servesSite],
	function* ({ asksFor }) {
		yield* outcomes([
			["a page of the app", () => asksFor("/notes", { headers: page }), APP],
			["a page with a hash in its name", () => asksFor("/release-a1b2c3d4.html"), { ...APP, body: "the release notes" }],
			["a script", () => asksFor("/assets/app-a1b2c3d4.js"), FOREVER],
			["a style", () => asksFor("/assets/app-DiwrgTda.css?version=2"), FOREVER],
			["the service worker", () => asksFor("/service-worker.js"), { cached: "no-cache", frames: [], status: 200 }],
			["a script with only words in its name", () => asksFor("/assets/theme-switcher.js"), { cached: "no-cache", status: 200 }],
			[
				"a prerendered page",
				() => asksFor("/about", { headers: page }),
				{ body: "about the notes", cached: "public, no-cache", contentType: "text/html; charset=utf-8", frames: UNFRAMED, status: 200 },
			],
			["the list of prerendered pages", () => asksFor("/prerendered.json"), { body: '{"paths":["/","/about"]}', cached: "no-cache", status: 200 }],
			["that page under its build path", () => asksFor("/prerendered/about.html"), { status: 404 }],
			["the build's manifest", () => asksFor("/prerendered/manifest.json"), { status: 404 }],
		]);
	},
);

notesApp.it(
	"a browser that already holds a file, asks for a part of a page or only for its headers gets the same rules with it",
	[servesSite],
	function* ({ asksFor }) {
		const { etag: script = "" } = yield* asksFor("/assets/app-a1b2c3d4.js");
		const { etag: index = "" } = yield* asksFor("/index.html");
		const kept = { cached: "no-store", frames: UNFRAMED };
		yield* outcomes([
			["the script again", () => asksFor("/assets/app-a1b2c3d4.js", { headers: { "if-none-match": script } }), { ...FOREVER, status: 304 }],
			["the page again", () => asksFor("/index.html", { headers: { "if-none-match": index } }), { ...kept, status: 304 }],
			["a part of the page", () => asksFor("/index.html", { headers: { range: "bytes=0-2" } }), { ...kept, body: "the", status: 206 }],
			["its headers", () => asksFor("/index.html", { method: "HEAD" }), { ...kept, body: "", status: 200 }],
		]);
	},
);

notesApp.it(
	"at / a visitor sees the welcome page, alice sees the app, and so does everybody while the session store is down or silent",
	[servesSite, signedIn("alice")],
	function* ({ asksFor, asksWhileSessionsStall, sessionLookups, storeGoesDown, storeGoesSilent }) {
		const alice = { headers: { ...page, cookie: "session=alice" } };
		const app = { ...APP, varies: "Cookie" };
		yield* outcomes([
			["a visitor without cookies", () => asksFor("/", { headers: page }), WELCOME],
			["sessions looked up", () => sessionLookups(), []],
			["a visitor with an old cookie", () => asksFor("/", { headers: { ...page, cookie: "session=bob" } }), WELCOME],
			["alice", () => asksFor("/", alice), app],
		]);

		yield* storeGoesDown();

		yield* outcomes([["alice while it is down", () => asksFor("/", alice), app]]);

		yield* storeGoesSilent();

		yield* outcomes([["alice while it is silent", () => asksWhileSessionsStall("/", alice), app]]);
	},
);

notesApp.it(
	"an app that lives under /app with a shell of its own keeps the same rules there, and its calls answer at /calls beside an old API that keeps /rpc",
	[servesPagesUnderApp, signedIn("alice")],
	function* ({ asksFor }) {
		const shell = { ...APP, body: "the app in its own shell" };
		const theme = `${JSON.stringify({ _tag: "Request", headers: [], id: "1", payload: {}, tag: "theme.current" })}\n`;
		yield* outcomes([
			["its first page, without a welcome page", () => asksFor("/app/", { headers: page }), { ...shell, varies: undefined }],
			["a page", () => asksFor("/app/notes?tab=open", { headers: page }), shell],
			["a script", () => asksFor("/app/assets/app-a1b2c3d4.js"), FOREVER],
			["the service worker", () => asksFor("/app/service-worker.js"), { cached: "no-cache", status: 200 }],
			[
				"a call",
				() => asksFor("/calls", { body: theme, headers: { "content-type": "application/ndjson", cookie: "session=alice" }, method: "POST" }),
				{ body: expect.stringContaining("alice's theme is not chosen"), status: 200 },
			],
			["the old API", () => asksFor("/rpc", { body: "hello", method: "POST" }), { body: "hello from 127.0.0.1, forwarded by nobody", status: 200 }],
		]);
	},
);
