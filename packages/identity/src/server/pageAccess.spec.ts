import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { REQUESTED_HEADERS } from "#test/app/doorVerbs.ts";
import { ANDROID_ORIGIN, NATIVE_ORIGIN } from "#test/app/settings.ts";
import { app, behindProxy, devServer, ownBaseUrl, passwordMember, publicUrl, siblingOrigins, withoutPhoneApp } from "#test/app/story.ts";

const PUBLIC_URL = "https://app.example.test";
const SIBLING = "https://frontend.example.com";
const alice = passwordMember("alice");

app.it(
	"the app's own page gets in with an HttpOnly cookie at every door, and no answer carries CORS or a token its script could read",
	[alice],
	function* ({ lastCors, lastTokens, profile, session, signIn, signsOut }) {
		const page = { cookie: "alice", from: "the app" };
		yield* outcomes([
			["sign-in", () => signIn("alice"), { answer: "signed in", cookie: "HttpOnly", credential: "none" }],
			["sign-in tokens", () => lastTokens(), { body: "none", header: "none" }],
			["session", () => session(page), "alice"],
			["session tokens", () => lastTokens(), { body: "none", header: "none" }],
			["profile over RPC", () => profile(page), "alice's profile"],
			["RPC CORS", () => lastCors(), { allowOrigin: "none" }],
			["profile without an Origin", () => profile({ cookie: "alice" }), "alice's profile"],
			["profile over the socket", () => profile(page, "socket"), "alice's profile"],
			["sign-out", () => signsOut(page), "signed out"],
		]);
	},
);

app.it(
	"with PUBLIC_URL, only the page at that address counts as the app's own, and a loopback page is refused before any session lookup",
	[withoutPhoneApp, publicUrl(PUBLIC_URL), alice],
	function* ({ lastCors, profile, sessionLookups, signIn, warnings }) {
		yield* outcomes([
			["loopback sign-in", () => signIn("alice"), { answer: 'forbidden: {"message":"Invalid origin","code":"INVALID_ORIGIN"}' }],
			["loopback profile", () => profile({ cookie: "alice", from: "the app" }), "failed with forbidden"],
			["session lookups", () => sessionLookups(), 0],
			[
				"warnings",
				() => warnings(),
				[
					expect.stringMatching(/^Better Auth: Invalid origin: http:\/\/127\.0\.0\.1:\d+$/u),
					expect.stringMatching(/^The session policy refused origin http:\/\/127\.0\.0\.1:\d+ calling members\.profile\. Add the origin/u),
				],
			],
			["public sign-in", () => signIn("alice", PUBLIC_URL), { answer: "signed in", cookie: "HttpOnly; Secure" }],
			["public profile", () => profile({ cookie: "alice", from: PUBLIC_URL }), "alice's profile"],
			["public CORS", () => lastCors(), { allowOrigin: PUBLIC_URL, credentials: "allowed" }],
		]);
	},
);

app.it(
	"a separate frontend the app lists gets in with its cookie, and every answer allows its credentials",
	[withoutPhoneApp, siblingOrigins([SIBLING]), alice],
	function* ({ lastCors, preflight, profile, session, signIn, signsOut }) {
		const cors = { allowOrigin: SIBLING, credentials: "allowed", vary: "Origin" };
		const granted = { ...cors, allowHeaders: REQUESTED_HEADERS, status: 204 };
		const frontend = { cookie: "alice", from: SIBLING };
		yield* outcomes([
			["auth preflight", () => preflight("/api/auth/get-session", SIBLING), granted],
			["sign-in", () => signIn("alice", SIBLING), { answer: "signed in", credential: "none" }],
			["session", () => session(frontend), "alice"],
			["session CORS", () => lastCors(), cors],
			["RPC preflight", () => preflight("/rpc", SIBLING), granted],
			["profile over RPC", () => profile(frontend), "alice's profile"],
			["RPC CORS", () => lastCors(), cors],
			["sign-out", () => signsOut(frontend), "signed out"],
		]);
	},
);

app.it(
	"behind the proxy that the host trusts, the app's own page and a listed frontend get in with their cookies",
	[siblingOrigins([SIBLING]), ...behindProxy({ publicHost: "app.example:8443" }), alice],
	function* ({ profile, session }) {
		const page = { cookie: "alice", from: "https://app.example:8443" };
		const frontend = { cookie: "alice", from: SIBLING };
		yield* outcomes([
			["the page's session, which a browser reads without an Origin", () => session({ cookie: "alice" }), "alice"],
			["the page's profile", () => profile(page), "alice's profile"],
			["the page's socket", () => profile(page, "socket"), "alice's profile"],
			["the frontend's session", () => session(frontend), "alice"],
			["the frontend's profile", () => profile(frontend), "alice's profile"],
		]);
	},
);

app.it(
	"behind that proxy our phone app gets in at every door from iOS and Android by its bearer alone, never by a browser's cookie",
	[...behindProxy(), alice],
	function* ({ everyDoor, profile }) {
		for (const origin of [NATIVE_ORIGIN, ANDROID_ORIGIN]) {
			const cors = { allowOrigin: origin, credentials: "not allowed", exposed: "set-auth-token", vary: "Origin" };
			const granted = { ...cors, allowHeaders: REQUESTED_HEADERS, status: 204 };
			expect(yield* everyDoor(origin, "alice")).toStrictEqual({
				authPreflight: granted,
				profileByBearer: "alice's profile",
				profileByCookie: "failed with unauthorized",
				profileByForgedMessage: "failed with unauthorized",
				profileCors: cors,
				rpcPreflight: granted,
				sessionByBearer: "alice",
				sessionByCookie: "no session",
				sessionCors: cors,
				signIn: { answer: "signed in", cookie: expect.any(String), credential: "issued" },
				socket: "opened",
			});
		}
		const phone = { cookie: "alice", from: NATIVE_ORIGIN };
		yield* outcomes([
			["a browser's cookie over the socket", () => profile(phone, "socket"), "failed with unauthorized"],
			["the bearer beside a browser's cookie", () => profile({ ...phone, bearer: "alice" }), "alice's profile"],
		]);
	},
);

app.it(
	"on a developer's machine the page of a dev server on any port signs in, and a site whose name points there does not",
	[devServer("localhost:5173"), alice],
	function* ({ passwordSignIn, signIn }) {
		yield* outcomes([
			["the page of the dev server", () => signIn("alice", "http://localhost:5173"), { answer: "signed in" }],
			["another site", () => passwordSignIn("alice", { from: { origin: "http://elsewhere.example:5173" } }), "INVALID_ORIGIN"],
		]);
	},
);

app.it(
	"when the app names its own address to Better Auth, the page of a dev server still signs in",
	[ownBaseUrl("http://127.0.0.1:3000"), devServer("127.0.0.1:3000"), alice],
	function* ({ signIn }) {
		expect(yield* signIn("alice", "http://localhost:5173")).toMatchObject({ answer: "signed in" });
	},
);
