import * as HttpStatus from "effect/http/HttpStatus";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { app, passwordMember } from "#test/app/story.ts";

const alice = passwordMember("alice");

app.it(
	"the shell stores Alice's credential at sign-in, sends it with every request and on each new socket without cookies, and clears it at sign-out",
	[alice],
	function* ({ shellChecksSession, shellCredentialsModes, shellReadsProfileOverSocket, shellSignsIn, shellSignsOut, storedCredentialSession }) {
		yield* shellSignsIn("alice");
		yield* outcomes([
			["stored credential", () => storedCredentialSession(), "alice"],
			["session check", () => shellChecksSession(), "alice"],
			["socket", () => shellReadsProfileOverSocket(), "alice's profile"],
			["credentials modes", () => shellCredentialsModes(), ["omit"]],
		]);

		yield* shellSignsOut();
		yield* outcomes([
			["stored credential after sign-out", () => storedCredentialSession(), "no credential"],
			["socket after sign-out", () => shellReadsProfileOverSocket(), "failed with unauthorized"],
		]);

		yield* shellSignsIn("alice");
		expect(yield* shellReadsProfileOverSocket()).toBe("alice's profile");
	},
);

app.it(
	"a session check sent with Alice's expired credential answers signed out and clears it",
	[alice],
	function* ({ expireStoredSessions, shellChecksSession, shellSignsIn, storedCredentialSession }) {
		yield* shellSignsIn("alice");
		yield* expireStoredSessions();

		yield* outcomes([
			["session check", () => shellChecksSession(), "no session"],
			["stored credential", () => storedCredentialSession(), "no credential"],
		]);
	},
);

app.it(
	"a session check sent with Alice's expired credential answers only after she signed in again, and leaves her new credential in place",
	[alice],
	function* ({ expireStoredSessions, heldCheckAnswers, shellSendsHeldSessionCheck, shellSignsIn, storedCredentialSession }) {
		yield* shellSignsIn("alice");
		yield* expireStoredSessions();
		yield* shellSendsHeldSessionCheck();
		yield* shellSignsIn("alice");

		yield* outcomes([
			["held check", () => heldCheckAnswers(), "no session"],
			["stored credential", () => storedCredentialSession(), "alice"],
		]);
	},
);

app.it(
	"a session check that a locked phone sends without Alice's credential leaves it in the storage",
	[alice],
	function* ({ shellChecksSession, shellLocks, shellSignsIn, storedCredentialSession }) {
		yield* shellSignsIn("alice");
		yield* shellLocks();

		yield* outcomes([
			["session check", () => shellChecksSession(), "no session"],
			["stored credential", () => storedCredentialSession(), "alice"],
		]);
	},
);

app.it(
	"the host records an error of the signed-out shell without a name, and names Alice on the one her stored credential signs",
	[alice],
	function* ({ reportedErrors, shellReportsError, shellSignsIn }) {
		expect(yield* shellReportsError()).toBe(HttpStatus.fromLiteral("Accepted"));

		yield* shellSignsIn("alice");

		yield* outcomes([
			["signed-in report", () => shellReportsError(), HttpStatus.fromLiteral("Accepted")],
			["people named on the errors", () => reportedErrors(), ["nobody", "alice"]],
		]);
	},
);
