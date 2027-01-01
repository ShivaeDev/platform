import { Effect } from "effect";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { APP_PAGE, NOTE_PAGE, STARTED_PAGE } from "#test/notes-app/siteFiles.ts";
import { notesApp } from "#test/notes-app/story.ts";
import { servesSite, signedIn } from "#test/notes-app/traits.ts";

const page = { accept: "text/html" };
const UNFRAMED = ["DENY", "frame-ancestors 'none'"];
const APP = { body: APP_PAGE, cached: "no-store", frames: UNFRAMED, status: 200 };
const STARTED = { ...APP, body: STARTED_PAGE };
const FOREVER = { cached: "public, max-age=31536000, immutable", frames: [], status: 200 };
const WELCOME = { body: "welcome to the notes", cached: "private, no-cache", frames: UNFRAMED, status: 200, varies: "Cookie, Accept-Encoding" };

notesApp.it(
	"a new release shows at once: pages are asked for again and never framed by another site, and only files named after their content are kept forever",
	[servesSite],
	function* ({ asksFor }) {
		yield* outcomes([
			["a page of the app", () => asksFor("/notes", { headers: page }), APP],
			["a page with code of its own, which comes along", () => asksFor("/attic/7?edit=1", { headers: page }), { ...APP, body: NOTE_PAGE }],
			["a page with a hash in its name", () => asksFor("/release-a1b2c3d4.html"), { ...APP, body: "the release notes" }],
			["a script", () => asksFor("/assets/app-a1b2c3d4.js"), FOREVER],
			["a style", () => asksFor("/assets/app-DiwrgTda.css?version=2"), FOREVER],
			["a script of an older release", () => asksFor("/assets/app-0ld5cr1pt.js", { headers: page }), { status: 404 }],
			["the map of a script", () => asksFor("/assets/app-a1b2c3d4.js%2Emap"), { body: "", status: 404 }],
			["the service worker", () => asksFor("/service-worker.js"), { cached: "no-cache", frames: [], status: 200 }],
			["an icon with its size in its name", () => asksFor("/icon-maskable-192.png"), { cached: "no-cache", status: 200 }],
			["a script with only words in its name", () => asksFor("/assets/theme-switcher.js"), { cached: "no-cache", status: 200 }],
			[
				"a prerendered page",
				() => asksFor("/about", { headers: page }),
				{
					body: "about the notes at https://www.notes.example/about",
					cached: "public, no-cache",
					contentType: "text/html; charset=utf-8",
					frames: UNFRAMED,
					status: 200,
				},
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
		const { etag: notes = "" } = yield* asksFor("/release-a1b2c3d4.html");
		const kept = { cached: "no-store", frames: UNFRAMED };
		yield* outcomes([
			["the script again", () => asksFor("/assets/app-a1b2c3d4.js", { headers: { "if-none-match": script } }), { ...FOREVER, status: 304 }],
			["the page again", () => asksFor("/release-a1b2c3d4.html", { headers: { "if-none-match": notes } }), { ...kept, status: 304 }],
			["a part of the page", () => asksFor("/release-a1b2c3d4.html", { headers: { range: "bytes=0-2" } }), { ...kept, body: "the", status: 206 }],
			["its headers", () => asksFor("/release-a1b2c3d4.html", { method: "HEAD" }), { ...kept, body: "", status: 200 }],
		]);
	},
);

notesApp.it(
	"a browser that reads brotli gets a page packed and the build's packed copy of a script, and the plain file where there is none or it asks for a part",
	[servesSite],
	function* ({ asksFor }) {
		const brotli = { "accept-encoding": "gzip, deflate, br, zstd" };
		const script = "/assets/app-a1b2c3d4.js";
		const plain = { body: "console.log('notes')", packedWith: undefined };
		const packed = {
			...FOREVER,
			body: "the script, packed",
			contentType: "text/javascript; charset=utf-8",
			packedWith: "br",
			varies: "Accept-Encoding",
		};
		yield* outcomes([
			["a page", () => asksFor("/terms", { headers: { ...page, ...brotli } }), { packedWith: "br", status: 200, varies: "Accept-Encoding" }],
			["the script", () => asksFor(script, { headers: brotli }), packed],
			["the script, for a browser without brotli", () => asksFor(script, { headers: { "accept-encoding": "gzip" } }), plain],
			["a part of it", () => asksFor(script, { headers: { ...brotli, range: "bytes=0-6" } }), { ...plain, body: "console", status: 206 }],
			[
				"a style without a copy",
				() => asksFor("/assets/app-DiwrgTda.css", { headers: brotli }),
				{ body: "main { color: red }", packedWith: undefined },
			],
		]);
	},
);

notesApp.it(
	"a chat or a search engine that is sent to the app learns the app's own address, gets each page's picture and sees that a link is an invitation, whatever its code, and a page that lives on the code in its address is left to the app",
	[servesSite],
	function* ({ asksFor }) {
		const invitation = {
			body: "sign up, you are invited",
			cached: "private, no-cache",
			contentType: "text/html; charset=utf-8",
			status: 200,
			varies: "Cookie, Accept-Encoding",
		};
		yield* outcomes([
			["the picture of a page", () => asksFor("/prerendered/assets/share-a1b2c3d4e5f6.png"), { ...FOREVER, contentType: "image/png" }],
			["an invitation", () => asksFor("/join/k3Jx-9", { headers: page }), invitation],
			["one with its code in the search", () => asksFor("/join/k3Jx-9?for=coach", { headers: page }), invitation],
			["a password reset with its token", () => asksFor("/reset-password?token=k3", { headers: page }), APP],
			["a password reset without one", () => asksFor("/reset-password?returnTo=/notes", { headers: page }), { body: "this link has expired" }],
			["a page below the invitation", () => asksFor("/join/k3Jx-9/members", { headers: page }), APP],
			["any other page, for a chat that accepts anything", () => asksFor("/notes", { headers: { accept: "*/*", range: "bytes=0-2" } }), APP],
			["a missing API address, for a program", () => asksFor("/api/missing", { headers: { accept: "*/*" } }), { status: 404 }],
			["the list for search engines", () => asksFor("/sitemap.xml"), { body: "<loc>https://www.notes.example/about</loc>", status: 200 }],
		]);
	},
);

function tag(name: string, content: string): string {
	return `<meta content="${content}" property="og:${name}"/>`;
}

notesApp.it(
	"a link to a shared list shows a chat the list's name and its photo, if it has one, in the app's own page, and a list that is gone, damaged or misspelled still opens the app",
	[servesSite],
	function* ({ asksFor }) {
		const shared = { cached: "no-store", contentType: "text/html; charset=utf-8", frames: UNFRAMED, status: 200 };
		yield* outcomes([
			["its name", () => asksFor("/shared/groceries"), { ...shared, body: expect.stringContaining(tag("title", "Groceries")) }],
			[
				"its words",
				() => asksFor("/shared/groceries"),
				{ ...shared, body: expect.stringContaining(tag("description", "Milk &lt; &quot;bread&quot; &amp; more")) },
			],
			[
				"the app's picture",
				() => asksFor("/shared/groceries"),
				{ ...shared, body: expect.stringContaining(tag("image", "https://www.notes.example/share.png")) },
			],
			[
				"the garden list's photo",
				() => Effect.map(asksFor("/shared/garden"), ({ body }) => body.match(/[^"]+(?=" property="og:image")/gu)),
				["https://www.notes.example/photos/7"],
			],
			["the app's name instead", () => asksFor("/shared/groceries"), { ...shared, body: expect.not.stringContaining('content="Notes"') }],
			["a list that is gone", () => asksFor("/shared/empty"), APP],
			["a damaged list", () => asksFor("/shared/lost"), APP],
			["a misspelled one", () => asksFor("/shared/grocery"), APP],
		]);
	},
);

notesApp.it(
	"at / a visitor sees the welcome page and behind an invitation the page to join, and alice sees the app, which finds out who she is and connects while its code still loads",
	[servesSite, signedIn("alice")],
	function* ({ asksFor, sessionLookups }) {
		yield* outcomes([
			["a visitor without cookies", () => asksFor("/", { headers: page }), WELCOME],
			["sessions looked up", () => sessionLookups(), []],
			["a visitor with an old cookie", () => asksFor("/", { headers: { ...page, cookie: "session=bob" } }), WELCOME],
			["alice", () => asksFor("/", { headers: { ...page, cookie: "session=alice" } }), { ...STARTED, varies: "Cookie, Accept-Encoding" }],
			["alice at a page of the app", () => asksFor("/notes", { headers: { ...page, cookie: "session=alice" } }), STARTED],
			["a visitor with an old cookie there", () => asksFor("/notes", { headers: { ...page, cookie: "session=bob" } }), APP],
			[
				"alice with an invitation",
				() => asksFor("/join/k3Jx-9", { headers: { ...page, cookie: "session=alice" } }),
				{ ...STARTED, varies: "Cookie, Accept-Encoding" },
			],
		]);
	},
);
