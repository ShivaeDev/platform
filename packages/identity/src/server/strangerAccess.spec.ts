import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { NATIVE_ORIGIN } from "#test/app/callers.ts";
import { app, behindProxy, originRequired, passwordMember, siblingOrigins, withoutPhoneApp } from "#test/app/story.ts";

const FORBIDDEN = "forbidden: Local same-origin requests only (problem)";
const INVALID_ORIGIN = 'forbidden: {"message":"Invalid origin","code":"INVALID_ORIGIN"}';
const NO_CORS = { allowOrigin: "none", credentials: "not allowed", exposed: "none", vary: "none" };
const REFUSED = expect.objectContaining({ allowOrigin: "none", status: 403 });
const EVERY_DOOR_CLOSED = {
	authPreflight: REFUSED,
	profileByBearer: FORBIDDEN,
	profileByCookie: FORBIDDEN,
	profileByForgedMessage: FORBIDDEN,
	profileCors: NO_CORS,
	rpcPreflight: REFUSED,
	sessionByBearer: FORBIDDEN,
	sessionByCookie: FORBIDDEN,
	sessionCors: NO_CORS,
	signIn: { answer: expect.stringMatching(/^forbidden: /u), cookie: "none", credential: "none" },
	socket: "refused with HTTP 403",
};
const alice = passwordMember("alice");

app.it(
	"a stranger's page is refused at every door before any session lookup, however close its origin is to ours",
	[alice],
	function* ({ everyDoor, sessionLookups }) {
		yield* outcomes([
			["a foreign site", () => everyDoor("https://attacker.example", "alice"), EVERY_DOOR_CLOSED],
			["a foreign site over plain HTTP", () => everyDoor("http://attacker.example", "alice"), EVERY_DOOR_CLOSED],
			["an origin that starts like the phone app's", () => everyDoor("capacitor://localhost.evil", "alice"), EVERY_DOOR_CLOSED],
			["the phone app's origin on another port", () => everyDoor("https://localhost:444", "alice"), EVERY_DOOR_CLOSED],
			["an opaque origin", () => everyDoor("null", "alice"), EVERY_DOOR_CLOSED],
			["session lookups", () => sessionLookups(), 0],
		]);
	},
);

app.it(
	"behind a proxy the host trusts, a stranger's page is refused at every door just the same",
	[...behindProxy(), alice],
	function* ({ everyDoor, sessionLookups }) {
		yield* outcomes([
			["a foreign site", () => everyDoor("https://attacker.example", "alice"), EVERY_DOOR_CLOSED],
			["our public address over plain HTTP", () => everyDoor("http://app.example", "alice"), EVERY_DOOR_CLOSED],
			["an opaque origin", () => everyDoor("null", "alice"), EVERY_DOOR_CLOSED],
			["session lookups", () => sessionLookups(), 0],
		]);
	},
);

app.it(
	"whoever goes around the proxy and forges its headers is refused at every door, even as our phone app",
	[...behindProxy({ trustedAddress: "127.0.0.2" }), alice],
	function* ({ everyDoor, sessionLookups }) {
		// The refusal stays readable to the phone app, which could otherwise not tell it from a lost connection.
		const readable = { allowOrigin: NATIVE_ORIGIN, credentials: "not allowed", exposed: "set-auth-token", vary: "Origin" };
		yield* outcomes([
			["our phone app's origin", () => everyDoor(NATIVE_ORIGIN, "alice"), { ...EVERY_DOOR_CLOSED, profileCors: readable, sessionCors: readable }],
			["our page's origin", () => everyDoor("https://app.example", "alice"), EVERY_DOOR_CLOSED],
			["session lookups", () => sessionLookups(), 0],
		]);
	},
);

app.it("a stranger's page that asks who is signed in leaves one warning with its origin and the reason", [alice], function* ({ session, warnings }) {
	yield* session({ cookie: "alice", from: "https://attacker.example" });

	expect(yield* warnings()).toStrictEqual([
		expect.stringMatching(/^Refused a request from https:\/\/attacker\.example: the app is at http:\/\/127\.0\.0\.1:\d+$/u),
	]);
});

app.it(
	"without a phone app too, a stranger's page gets nothing from a visitor's cookie: no door opens, nobody is signed out and no answer is readable",
	[withoutPhoneApp, siblingOrigins(["https://frontend.example.com"]), alice],
	function* ({ lastCors, preflight, profile, session, sessionLookups, signIn, signsOut, socketUpgrade }) {
		const from = "https://other.frontend.example.com";
		const visitor = { cookie: "alice", from };
		yield* outcomes([
			["preflight", () => preflight("/rpc", from), REFUSED],
			["sign-in", () => signIn("alice", from), { answer: INVALID_ORIGIN, credential: "none" }],
			["RPC", () => profile(visitor), FORBIDDEN],
			["RPC CORS", () => lastCors(), NO_CORS],
			["socket", () => socketUpgrade(from), "refused with HTTP 403"],
			["session lookups", () => sessionLookups(), 0],
			["sign-out", () => signsOut(visitor), INVALID_ORIGIN],
			["session", () => session(visitor), "alice"],
			["session CORS, without which the page cannot read it", () => lastCors(), NO_CORS],
		]);
	},
);

app.it(
	"a request that names two forwarded hosts is refused, since the proxy vouches for one address only",
	[...behindProxy({ publicHost: "app.example, attacker.example" }), alice],
	function* ({ profile }) {
		expect(yield* profile({ cookie: "alice", from: "https://app.example" })).toBe(FORBIDDEN);
	},
);

app.it(
	"an app that requires an Origin refuses a caller without one, even with alice's cookie, and keeps serving its own page",
	[withoutPhoneApp, originRequired, alice],
	function* ({ profile }) {
		yield* outcomes([
			["without an Origin", () => profile({ cookie: "alice" }), "failed with forbidden"],
			["the app's own page", () => profile({ cookie: "alice", from: "the app" }), "alice's profile"],
		]);
	},
);

app.it("a login provider that posts its answer from its own page still reaches its callback", [], function* ({ providerPostsBack }) {
	expect(yield* providerPostsBack("apple", "https://appleid.apple.com")).toBe("sent on to /api/auth/callback/apple");
});
