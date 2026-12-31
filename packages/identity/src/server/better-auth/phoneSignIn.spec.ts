import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { googleAnswers } from "#test/app/googleTraits.ts";
import { app, passwordMember } from "#test/app/story.ts";

app.it(
	"Google opens in the phone's browser and brings bob back into the app, which alone keeps his login; signing in again ends the old one",
	[googleAnswers, passwordMember("bob")],
	function* ({ shellHolds, profile, shellReadsProfileOverSocket, shellUsesGoogle, storedCredentialSession }) {
		shellHolds("bob");
		yield* outcomes([
			["Google", () => shellUsesGoogle("bob"), "/arrived"],
			["stored credential", () => storedCredentialSession(), "bob"],
			["socket", () => shellReadsProfileOverSocket(), "bob's profile"],
			["the login he had before", () => profile({ bearer: "bob" }), "failed with unauthorized"],
		]);
	},
);

app.it(
	"alice adds Google in the app with her password, and stays signed in",
	[googleAnswers, passwordMember("alice")],
	function* ({ shellAddsGoogle, shellSignsIn, storedCredentialSession, waysToSignIn }) {
		yield* shellSignsIn("alice");
		yield* outcomes([
			["with a wrong password", () => shellAddsGoogle("private", "wrong-password"), "INVALID_PASSWORD"],
			["with hers", () => shellAddsGoogle("private"), "/arrived"],
			["her ways", () => waysToSignIn("alice"), ["password", "GitHub", "Google private@example.test"]],
			["stored credential", () => storedCredentialSession(), "alice"],
		]);
	},
);

app.it(
	"an app that catches bob's answer from Google gets nothing for it, and his answer signs nobody else in",
	[googleAnswers, passwordMember("bob")],
	function* ({ otherAppCatchesGoogle, shellGetsCaughtLink, storedCredentialSession }) {
		yield* outcomes([
			["without the proof", () => otherAppCatchesGoogle("bob"), "/refused?error=state_mismatch"],
			["in an app that asked for its own", () => shellGetsCaughtLink(), "/refused?error=state_mismatch"],
			["stored credential", () => storedCredentialSession(), "no credential"],
		]);
	},
);
