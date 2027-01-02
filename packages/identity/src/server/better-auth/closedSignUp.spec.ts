import { Effect } from "effect";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { mailsCodes } from "#test/app/emailTraits.ts";
import { googleAnswers } from "#test/app/googleTraits.ts";
import { app, configured, passwordMember } from "#test/app/story.ts";

app.it(
	"nobody signs up in a club, also not with Google",
	[googleAnswers, mailsCodes({ signUp: false }), passwordMember("alice")],
	function* ({ googleSignIn }) {
		yield* outcomes([
			["bob", () => googleSignIn("bob"), expect.stringContaining("signup_disabled")],
			["alice", () => googleSignIn("alice"), "alice's account"],
		]);
	},
);

app.it(
	"alice leaves the club while her code is on its way: the right code makes her no new account",
	[mailsCodes({ signUp: false }), passwordMember("alice")],
	function* ({ asksForCode, deletesAccountNaming, people, usesCode }) {
		yield* asksForCode("alice");
		yield* outcomes([
			["she leaves", () => deletesAccountNaming("alice", "alice@example.test"), "deleted"],
			["her code", () => usesCode("alice", { calls: "Alice" }), "CODE_WRONG"],
			["the people", () => people(), []],
		]);
	},
);

app.it(
	"where nobody has a password, the admin step asks for none, and alice gets in with a code",
	[mailsCodes({ signUp: false })],
	function* ({ asksForCode, people, provisionsAdmin, usesCode, waysToSignIn }) {
		yield* outcomes([
			["the step", () => provisionsAdmin("alice", ""), "provisioned"],
			["the people", () => people(), ["Administrator is owner"]],
			["alice asks", () => asksForCode("alice"), "accepted"],
			["her code", () => usesCode("alice"), expect.stringContaining("account")],
			["ways", () => waysToSignIn("alice"), []],
		]);
	},
);

app.it(
	"where nobody signs up, a password makes no account either",
	[configured("nobody signs up", { signUp: false })],
	function* ({ people, signUp }) {
		yield* signUp("bob").pipe(Effect.ignoreCause);
		yield* outcomes([["the people", () => people(), []]]);
	},
);
