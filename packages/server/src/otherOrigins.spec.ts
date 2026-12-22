import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { DESK_ORIGIN, PHONE_ORIGIN } from "#test/notes-app/host.ts";
import { notesApp } from "#test/notes-app/story.ts";
import { servesPagesUnderApp, servesSite, signedIn } from "#test/notes-app/traits.ts";

const NO_CORS = { allowedHeaders: undefined, allowedMethods: undefined, allowedOrigin: undefined, credentials: undefined, exposed: undefined };
const REFUSED = {
	...NO_CORS,
	body: expect.stringContaining('"detail":"Local same-origin requests only"'),
	contentType: "application/problem+json",
	status: 403,
};
const asking = { "access-control-request-headers": "content-type", "access-control-request-method": "POST" };
const stranger = { headers: { ...asking, origin: "https://elsewhere.example" }, method: "OPTIONS" };

notesApp.it(
	"another site that asks whether it may call the app is told no and why, whatever it asks for, and nothing of the app runs",
	[servesSite],
	function* ({ asksFor, noticed }) {
		yield* outcomes([
			["the calls", () => asksFor("/rpc", stranger), REFUSED],
			["the sign-in", () => asksFor("/api/auth/get-session", stranger), REFUSED],
			["an app route", () => asksFor("/export", stranger), REFUSED],
			["the old API, which would let anybody in", () => asksFor("/old-api", stranger), REFUSED],
			["the health", () => asksFor("/health", stranger), REFUSED],
			["a page", () => asksFor("/about", stranger), REFUSED],
			["what ran", () => noticed(), []],
		]);
	},
);

notesApp.it(
	"another site is told no at the calls' own path and at an old API that keeps /rpc",
	[servesPagesUnderApp],
	function* ({ asksFor, noticed }) {
		yield* outcomes([
			["the calls", () => asksFor("/calls", stranger), REFUSED],
			["the old API", () => asksFor("/rpc", stranger), REFUSED],
			["what ran", () => noticed(), []],
		]);
	},
);

notesApp.it(
	"alice's page at the desk address, which the app lists, may use an app route and the health with her cookie, and another site reads neither",
	[servesSite, signedIn("alice")],
	function* ({ asksFor, noticed }) {
		const allowed = { allowedOrigin: DESK_ORIGIN, credentials: "true" };
		const cookie = "session=alice";
		yield* outcomes([
			[
				"asking first",
				() => asksFor("/export", { headers: { ...asking, origin: DESK_ORIGIN }, method: "OPTIONS" }),
				{ ...allowed, allowedHeaders: "content-type", allowedMethods: "GET, HEAD, PUT, PATCH, POST, DELETE", status: 204 },
			],
			["what ran", () => noticed(), []],
			[
				"the export",
				() => asksFor("/export", { headers: { cookie, origin: DESK_ORIGIN } }),
				{ ...allowed, body: "exported with session=alice", status: 200 },
			],
			["the health", () => asksFor("/health", { headers: { origin: DESK_ORIGIN } }), { ...allowed, status: 200 }],
			["another site", () => asksFor("/export", { headers: { origin: "https://elsewhere.example" } }), { ...NO_CORS, status: 200 }],
			["a server without an origin", () => asksFor("/export"), { ...NO_CORS, status: 200 }],
		]);
	},
);

notesApp.it(
	"the phone app may use an app route with its token, and a cookie its shell sends along never reaches the route",
	[servesSite],
	function* ({ asksFor }) {
		const allowed = { allowedOrigin: PHONE_ORIGIN, credentials: undefined };
		yield* outcomes([
			["asking first", () => asksFor("/export", { headers: { ...asking, origin: PHONE_ORIGIN }, method: "OPTIONS" }), { ...allowed, status: 204 }],
			[
				"the export",
				() => asksFor("/export", { headers: { cookie: "session=alice", origin: PHONE_ORIGIN } }),
				{ ...allowed, body: "exported with no cookie", exposed: "set-auth-token", status: 200 },
			],
		]);
	},
);
