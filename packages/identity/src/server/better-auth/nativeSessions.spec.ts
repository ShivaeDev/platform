import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import type { ForgedBearer } from "#test/native-sessions/callers.ts";
import { cookieOnly, nativeSessions, passwordAccount, signedIn } from "#test/native-sessions/story.ts";

const alice = signedIn("alice");
const both = signedIn("alice", "bob");
const UNAUTHORIZED = "failed with unauthorized";

nativeSessions.it(
	"Alice's phone sign-in issues a signed bearer the WebView may read, while her browser gets an HttpOnly cookie and never a token",
	[passwordAccount("alice")],
	function* ({ browserSignsIn, exposedHeaders, issuedCredential, profile, sessionTokens, signIn }) {
		yield* signIn("alice");
		const browser = yield* browserSignsIn("alice");

		expect(browser).toStrictEqual({
			bearerCredential: "none",
			cookie: "HttpOnly session cookie",
			exposedHeaders: "no auth token",
			responseToken: "none",
		});
		yield* outcomes([
			["the phone's credential", () => issuedCredential("alice"), "signed"],
			["the phone's exposed headers", () => exposedHeaders("alice"), expect.stringContaining("set-auth-token")],
			["the browser's profile", () => profile({ cookie: "alice in the browser" }, "alice in the browser"), "alice's profile"],
			["the browser's session answer", () => sessionTokens({ cookie: "alice in the browser" }), { bearerCredential: "none", sessionToken: "none" }],
		]);
	},
);

nativeSessions.it(
	"Alice's and Bob's bearers each read their own profile and linked account, and not each other's",
	[both],
	function* ({ profile, providerAccounts, sessionUser }) {
		yield* outcomes([
			["Alice's session", () => sessionUser({ bearer: "alice" }), "alice"],
			["Alice's profile", () => profile({ bearer: "alice" }, "alice"), "alice's profile"],
			["Alice's linked accounts", () => providerAccounts({ bearer: "alice" }), [{ accountId: "alice-github", providerId: "github" }]],
			["Bob's profile", () => profile({ bearer: "bob" }, "bob"), "bob's profile"],
			["Bob's profile for Alice", () => profile({ bearer: "alice" }, "bob"), "failed with forbidden"],
		]);
	},
);

nativeSessions.it(
	"a request with Alice's bearer and Bob's cookie acts as Bob everywhere, and once he signs out it acts as nobody",
	[both],
	function* ({ profile, providerAccounts, sessionUser, signsOut }) {
		const mixed = { bearer: "alice", cookie: "bob" };
		yield* outcomes([
			["session", () => sessionUser(mixed), "bob"],
			["profile", () => profile(mixed, "bob"), "bob's profile"],
			["linked accounts", () => providerAccounts(mixed), [{ accountId: "bob-github", providerId: "github" }]],
		]);

		yield* signsOut(mixed);

		yield* outcomes([
			["profile", () => profile(mixed, "bob"), UNAUTHORIZED],
			["linked accounts", () => providerAccounts(mixed), UNAUTHORIZED],
			["Alice's bearer alone", () => profile({ bearer: "alice" }, "alice"), "alice's profile"],
		]);
	},
);

nativeSessions.it(
	"a bearer that is missing, forged or tampered with reads no profile and finds no session",
	[alice],
	function* ({ profile, sessionUser }) {
		for (const kind of ["missing", "unsigned", "prefixed", "tampered", "malformed", "invented"] satisfies ForgedBearer[]) {
			yield* outcomes([
				[`${kind} bearer's profile`, () => profile({ forged: [kind, "alice"] }, "alice"), UNAUTHORIZED],
				[`${kind} bearer's session`, () => sessionUser({ forged: [kind, "alice"] }), "no session"],
			]);
		}
	},
);

nativeSessions.it(
	"after Alice's session expires, her bearer fails the profile RPC as unauthorized and finds no session",
	[alice],
	function* ({ profile, sessionExpires, sessionUser }) {
		expect(yield* profile({ bearer: "alice" }, "alice")).toBe("alice's profile");

		yield* sessionExpires();

		yield* outcomes([
			["profile", () => profile({ bearer: "alice" }, "alice"), UNAUTHORIZED],
			["session", () => sessionUser({ bearer: "alice" }), "no session"],
		]);
	},
);

nativeSessions.it(
	"signing out revokes Alice's bearer and ends her open socket subscription as unauthorized",
	[alice],
	function* ({ profile, revalidationIntervalPasses, signsOut, subscribes, subscriptionEnding }) {
		yield* subscribes("alice");

		yield* signsOut({ bearer: "alice" });
		yield* revalidationIntervalPasses();

		yield* outcomes([
			["profile", () => profile({ bearer: "alice" }, "alice"), UNAUTHORIZED],
			["subscription", () => subscriptionEnding(), UNAUTHORIZED],
		]);
	},
);

nativeSessions.it(
	"signing in again revokes Alice's old bearer and subscription while the replacement bearer reads her profile",
	[passwordAccount("alice")],
	function* ({ profile, revalidationIntervalPasses, signsInAgain, subscribes, subscriptionEnding }) {
		yield* subscribes("alice");

		yield* signsInAgain("alice");
		yield* revalidationIntervalPasses();

		yield* outcomes([
			["old bearer", () => profile({ bearer: "alice" }, "alice"), UNAUTHORIZED],
			["replacement bearer", () => profile({ bearer: "alice's replacement" }, "alice"), "alice's profile"],
			["subscription", () => subscriptionEnding(), UNAUTHORIZED],
		]);
	},
);

nativeSessions.it(
	"Alice's bearer reaches host logs and spans only as a redacted value",
	[alice],
	function* ({ credentialLeaks, diagnosticMentions, hostStops, recordDiagnostics }) {
		yield* recordDiagnostics("alice");
		yield* hostStops();

		yield* outcomes([
			["encoded redaction", () => diagnosticMentions('"encoded":"Bearer <redacted>"'), ["logs"]],
			["leaks", () => credentialLeaks("alice"), []],
			["redacted bearer", () => diagnosticMentions("Bearer <redacted>"), ["logs", "spans"]],
		]);
	},
);

nativeSessions.it(
	"an app without a phone app takes Alice's cookie and refuses her session token or cookie value as a bearer",
	[cookieOnly, alice],
	function* ({ profile }) {
		yield* outcomes([
			["cookie", () => profile({ cookie: "alice" }, "alice"), "alice's profile"],
			["session token as a bearer", () => profile({ tokenAsBearer: "alice" }, "alice"), UNAUTHORIZED],
			["cookie value as a bearer", () => profile({ cookieValueAsBearer: "alice" }, "alice"), UNAUTHORIZED],
		]);
	},
);
