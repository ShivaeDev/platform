import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { notesApp } from "#test/notes-app/story.ts";
import { bodyLimit, servesSite } from "#test/notes-app/traits.ts";

const GUARDED = { referrer: "strict-origin-when-cross-origin", typed: "nosniff" };
const OVER_HTTPS = { "x-forwarded-proto": "https" };

notesApp.it(
	"every answer tells the browser not to guess its type or send its address to other sites, and over https to come back only over https",
	[servesSite, bodyLimit(4)],
	function* ({ asksFor }) {
		yield* outcomes([
			["a page", () => asksFor("/notes", { headers: { accept: "text/html" } }), { ...GUARDED, status: 200, transport: undefined }],
			[
				"a page over https",
				() => asksFor("/notes", { headers: { ...OVER_HTTPS, accept: "text/html" } }),
				{ ...GUARDED, transport: "max-age=31536000" },
			],
			[
				"a route of the app",
				() => asksFor("/old-api", { body: "hi", headers: OVER_HTTPS, method: "POST" }),
				{ ...GUARDED, transport: "max-age=31536000" },
			],
			["a body that is too large", () => asksFor("/old-api", { body: "hello", method: "POST" }), { ...GUARDED, status: 413 }],
			["an address that is not there", () => asksFor("/nowhere", { method: "PUT" }), { ...GUARDED, status: 404 }],
		]);
	},
);
