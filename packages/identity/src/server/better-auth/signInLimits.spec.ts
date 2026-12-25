import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { limitStorageIsGone, proxyNamesVisitors, secondServer, twoSignInsPerMinute } from "#test/app/signInTraits.ts";
import { app, passwordMember } from "#test/app/story.ts";

const LIMITED = "HTTP 429";
const people = passwordMember("alice", "bob");

app.it(
	"behind the proxy each visitor has their own sign-ins per minute, no forged address buys more or reaches the session, and whom the proxy does not name counts as the proxy",
	[proxyNamesVisitors, twoSignInsPerMinute, people],
	function* ({ addressSources, diagnosticMentions, hostStops, passwordSignIn, sessionAddresses }) {
		const alice = { "x-real-ip": "203.0.113.10" };
		yield* outcomes([
			["alice", () => passwordSignIn("alice", { from: { ...alice, "x-forwarded-for": "198.51.100.1" } }), "signed in"],
			["alice again", () => passwordSignIn("alice", { from: { ...alice, "x-forwarded-for": "198.51.100.2" } }), "signed in"],
			["alice once more", () => passwordSignIn("alice", { from: { ...alice, "x-forwarded-for": "198.51.100.3" } }), LIMITED],
			["bob", () => passwordSignIn("bob", { from: { "x-real-ip": "203.0.113.20" } }), "signed in"],
			["bob, whom the proxy does not name", () => passwordSignIn("bob", { from: { "x-forwarded-for": "198.51.100.4" } }), "signed in"],
			["sessions", () => sessionAddresses(), ["alice at 203.0.113.10", "alice at 203.0.113.10", "bob at 127.0.0.1", "bob at 203.0.113.20"]],
		]);
		yield* hostStops();
		yield* outcomes([
			[
				"what the traces say of the address",
				() => addressSources(),
				[...Array.from({ length: 4 }, () => "auth.rate_limit.address_source: forwarded"), "auth.rate_limit.address_source: peer"],
			],
			["addresses in logs and traces", () => diagnosticMentions("203.0.113"), []],
		]);
	},
);

app.it(
	"whoever connects without the proxy is counted and stored under the address of the connection, whatever the headers say",
	[twoSignInsPerMinute, people],
	function* ({ addressSources, hostStops, passwordSignIn, sessionAddresses }) {
		yield* outcomes([
			["alice", () => passwordSignIn("alice", { from: { "x-forwarded-for": "198.51.100.1", "x-platform-client-ip": "198.51.100.1" } }), "signed in"],
			["alice again", () => passwordSignIn("alice", { from: { "x-platform-client-ip": "198.51.100.2", "x-real-ip": "198.51.100.2" } }), "signed in"],
			["alice once more", () => passwordSignIn("alice", { from: { "x-forwarded-for": "198.51.100.3" } }), LIMITED],
			["sessions", () => sessionAddresses(), ["alice at 127.0.0.1", "alice at 127.0.0.1"]],
		]);
		yield* hostStops();
		expect(yield* addressSources()).toStrictEqual(Array.from({ length: 3 }, () => "auth.rate_limit.address_source: peer"));
	},
);

app.it(
	"whoever has used up their sign-ins hears in whole seconds how long to wait, counted from the first one, and may then try again",
	[twoSignInsPerMinute, people],
	function* ({ secondsToWait }) {
		yield* outcomes([
			["alice", () => secondsToWait("alice", 0), null],
			["alice again", () => secondsToWait("alice", "20 seconds"), null],
			["one too many", () => secondsToWait("alice", "500 millis"), "40"],
			["when that time is over", () => secondsToWait("alice", "39500 millis"), null],
		]);
	},
);

app.it(
	"two servers count alice's sign-ins together, and bob has his own",
	[proxyNamesVisitors, twoSignInsPerMinute, secondServer, people],
	function* ({ passwordSignIn }) {
		const alice = { from: { "x-real-ip": "203.0.113.10" } };
		const second = { on: "the second server" } as const;
		yield* outcomes([
			["alice", () => passwordSignIn("alice", alice), "signed in"],
			["alice on the second server", () => passwordSignIn("alice", { ...alice, ...second }), "signed in"],
			["alice again", () => passwordSignIn("alice", alice), LIMITED],
			["alice again on the second server", () => passwordSignIn("alice", { ...alice, ...second }), LIMITED],
			["bob on the second server", () => passwordSignIn("bob", { from: { "x-real-ip": "203.0.113.20" }, ...second }), "signed in"],
		]);
	},
);

app.it(
	"when the storage of the limits is gone, nobody may guess passwords without a limit: sign-in is unavailable",
	[twoSignInsPerMinute, limitStorageIsGone, people],
	function* ({ passwordSignIn }) {
		expect(yield* passwordSignIn("alice")).toBe("HTTP 503");
	},
);
