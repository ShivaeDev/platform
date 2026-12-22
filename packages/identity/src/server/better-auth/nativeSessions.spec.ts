import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { app, passwordMember, signedIn, withoutPhoneApp } from "#test/app/story.ts";

const UNAUTHORIZED = "failed with unauthorized";

app.it(
	"a request with Alice's bearer and Bob's cookie acts as Bob everywhere, and once he signs out it acts as nobody",
	[signedIn("alice", "bob")],
	function* ({ accountReads, profile, session, signsOut }) {
		const mixed = { bearer: "alice", cookie: "bob", from: "the app" };
		yield* outcomes([
			["session", () => session(mixed), "bob"],
			["profile", () => profile(mixed), "bob's profile"],
			["linked accounts", () => accountReads(mixed), expect.arrayContaining([[{ accountId: "1002", providerId: "github" }]])],
		]);

		yield* signsOut(mixed);

		yield* outcomes([
			["profile", () => profile(mixed), UNAUTHORIZED],
			["linked accounts", () => accountReads(mixed), UNAUTHORIZED],
			["Alice's bearer alone", () => profile({ bearer: "alice" }), "alice's profile"],
		]);
	},
);

app.it(
	"a bearer that is missing, forged or tampered with reads no profile and finds no session",
	[signedIn("alice")],
	function* ({ profile, session }) {
		yield* outcomes([
			["no bearer's profile", () => profile({}), UNAUTHORIZED],
			["no bearer's session", () => session({}), "no session"],
			["unsigned token's profile", () => profile({ forged: ["unsigned", "alice"] }), UNAUTHORIZED],
			["unsigned token's session", () => session({ forged: ["unsigned", "alice"] }), "no session"],
			["prefixed bearer's profile", () => profile({ forged: ["prefixed", "alice"] }), UNAUTHORIZED],
			["prefixed bearer's session", () => session({ forged: ["prefixed", "alice"] }), "no session"],
			["tampered bearer's profile", () => profile({ forged: ["tampered", "alice"] }), UNAUTHORIZED],
			["tampered bearer's session", () => session({ forged: ["tampered", "alice"] }), "no session"],
			["malformed bearer's profile", () => profile({ forged: ["malformed", "alice"] }), UNAUTHORIZED],
			["malformed bearer's session", () => session({ forged: ["malformed", "alice"] }), "no session"],
			["invented bearer's profile", () => profile({ forged: ["invented", "alice"] }), UNAUTHORIZED],
			["invented bearer's session", () => session({ forged: ["invented", "alice"] }), "no session"],
		]);
	},
);

app.it(
	"signing in again ends Alice's old bearer, and its open subscription at the next change, while the new bearer reads her profile",
	[passwordMember("alice")],
	function* ({ announceChange, followsNote, profile, signsInAgain, streamEndings }) {
		yield* followsNote({ bearer: "alice" });

		yield* signsInAgain("alice");
		yield* announceChange();

		yield* outcomes([
			["old bearer", () => profile({ bearer: "alice" }), UNAUTHORIZED],
			["new bearer", () => profile({ bearer: "alice's new session" }), "alice's profile"],
			["subscription", () => streamEndings(), { note: UNAUTHORIZED }],
		]);
	},
);

app.it(
	"Alice's bearer reaches host logs and spans only as a redacted value",
	[signedIn("alice")],
	function* ({ credentialLeaks, diagnosticMentions, hostStops, recordsDiagnostics }) {
		yield* recordsDiagnostics({ bearer: "alice" });
		yield* hostStops();

		yield* outcomes([
			["encoded redaction", () => diagnosticMentions('"encoded":"Bearer <redacted>"'), ["logs"]],
			["leaks", () => credentialLeaks("alice"), []],
			["redacted bearer", () => diagnosticMentions("Bearer <redacted>"), ["logs", "spans"]],
		]);
	},
);

app.it(
	"an app without a phone app takes Alice's cookie and refuses every form of her session as a bearer",
	[withoutPhoneApp, signedIn("alice")],
	function* ({ profile }) {
		yield* outcomes([
			["cookie", () => profile({ cookie: "alice" }), "alice's profile"],
			["the bearer a phone app would hold", () => profile({ bearer: "alice" }), UNAUTHORIZED],
			["session token as a bearer", () => profile({ forged: ["unsigned", "alice"] }), UNAUTHORIZED],
			["cookie value as a bearer", () => profile({ forged: ["cookie value", "alice"] }), UNAUTHORIZED],
		]);
	},
);
