import { Effect } from "effect";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { secondDevice } from "#test/app/memberTraits.ts";
import { deletesWithoutRoles, givesProjectsToBob, notesAndProjects, pendingCodes, requiredReviewAuthor } from "#test/app/ownedDataTraits.ts";
import { livesIn, movedTo } from "#test/app/preferenceTraits.ts";
import { HandOverRefused } from "#test/app/projectHandOver.ts";
import { app, passwordMember, passwordMemberAs, signedInAs, singleConnectionApp } from "#test/app/story.ts";

const INCORRECT = "failed with bad request: The password is incorrect.";
const NO_PASSWORD = "failed with bad request: Enter your current password.";
const REFUSED = "failed with unauthorized";
const LAST_ASSIGNER = "failed with precondition failed: You are the last person who can assign roles. Give that role to someone else first.";
const BOTH = ["alice", "bob"];
const UNTOUCHED = { notes: BOTH, projects: BOTH };

app.it(
	"alice deletes her account with her password: what she owns, her sign-in and her sessions on her laptop and her phone go, bob keeps his, and the pages that show her learn of it",
	[passwordMemberAs({ alice: "member", bob: "owner" }), secondDevice("alice", "alice's phone"), notesAndProjects],
	function* ({ announcedKeys, deletesAccount, ownersIn, passwordSignIn, profile }) {
		yield* outcomes([
			["owners before", () => ownersIn("notes", "projects"), UNTOUCHED],
			["alice's laptop before", () => profile({ cookie: "alice" }), "alice's profile"],
			["alice's phone before", () => profile({ cookie: "alice's phone" }), "alice's profile"],
		]);

		const answer = yield* deletesAccount("alice");

		yield* outcomes([
			["answer", answer, "deleted"],
			["owners", () => ownersIn("notes", "projects"), { notes: ["bob"], projects: ["bob"] }],
			["alice signs in", () => passwordSignIn("alice"), "INVALID_EMAIL_OR_PASSWORD"],
			["alice's laptop", () => profile({ cookie: "alice" }), REFUSED],
			["alice's phone", () => profile({ cookie: "alice's phone" }), REFUSED],
			["bob", () => profile({ cookie: "bob" }), "bob's profile"],
			[
				"announced keys",
				announcedKeys,
				["identity.users:alice", "identity.users", "identity.roles:alice", "identity.roles", "identity.sessions", "identity.sessions:*"],
			],
		]);
	},
);

singleConnectionApp.it(
	"an app without roles, without a hand-over and with Better Auth's own hashing deletes alice's account on the one connection it has, and no table names her any more",
	[
		deletesWithoutRoles,
		passwordMember("alice", "bob"),
		livesIn({ alice: "Europe/Berlin", bob: "Asia/Tokyo" }),
		movedTo({ alice: "Asia/Bangkok", bob: "Europe/Berlin" }),
		notesAndProjects,
		pendingCodes(...BOTH),
	],
	function* ({ deletesAccount, tablesNaming }) {
		const everywhere = ["account", "identity_account_preferences", "identity_past_zones", "notes", "projects", "session", "user", "verification"];
		yield* outcomes([["tables that name alice before", () => tablesNaming("alice"), everywhere]]);

		const answer = yield* deletesAccount("alice");

		yield* outcomes([
			["answer", answer, "deleted"],
			["tables that name alice", () => tablesNaming("alice"), []],
			["tables that name bob", () => tablesNaming("bob"), everywhere],
		]);
	},
);

app.it(
	"the app's hand-over runs before the erase, so the project that it gives to bob stays while alice's note goes",
	[givesProjectsToBob(), passwordMember("alice", "bob"), notesAndProjects],
	function* ({ deletesAccount, ownersIn }) {
		yield* outcomes([
			["answer", () => deletesAccount("alice"), "deleted"],
			["owners", () => ownersIn("notes", "projects"), { notes: ["bob"], projects: ["bob", "bob"] }],
		]);
	},
);

app.it(
	"when the hand-over fails, its own change rolls back with the deletion, alice still signs in with every row in place, and the log names the hand-over",
	[givesProjectsToBob(Effect.fail(new HandOverRefused())), passwordMember("alice", "bob"), notesAndProjects],
	function* ({ announcedKeys, deletesAccount, diagnosticMentions, hostStops, ownersIn, passwordSignIn }) {
		const answer = yield* deletesAccount("alice");

		yield* outcomes([
			["answer", answer, "failed with internal server error"],
			["announced keys", announcedKeys, []],
			["owners", () => ownersIn("notes", "projects"), UNTOUCHED],
			["alice signs in", () => passwordSignIn("alice"), "signed in"],
		]);

		yield* hostStops();
		yield* outcomes([["where the hand-over stands", () => diagnosticMentions("Projects.handOver"), ["logs", "spans"]]]);
	},
);

app.it(
	"when the last step fails because alice's review cannot lose its author, the hand-over and the erase roll back, whether she or an admin deletes her account, and alice still signs in with every row in place",
	[givesProjectsToBob(), passwordMember("alice", "bob"), notesAndProjects, requiredReviewAuthor],
	function* ({ announcedKeys, deletesAccount, ownersIn, passwordSignIn, profile, removes }) {
		yield* outcomes([
			["alice deletes it", () => deletesAccount("alice"), "failed with internal server error"],
			["an admin does", () => removes("alice"), "failed with auth unavailable"],
			["announced keys", announcedKeys, []],
			["owners", () => ownersIn("notes", "projects"), UNTOUCHED],
			["alice's session", () => profile({ cookie: "alice" }), "alice's profile"],
			["alice signs in", () => passwordSignIn("alice"), "signed in"],
		]);
	},
);

app.it(
	"a wrong, an empty and an overlong password are refused in words alice can act on, and nothing is deleted",
	[passwordMember("alice", "bob"), notesAndProjects],
	function* ({ deletesAccount, ownersIn, profile }) {
		yield* outcomes([
			["wrong", () => deletesAccount("alice", "wrong-password"), INCORRECT],
			["empty", () => deletesAccount("alice", ""), NO_PASSWORD],
			["overlong", () => deletesAccount("alice", "x".repeat(1000)), NO_PASSWORD],
			["owners", () => ownersIn("notes", "projects"), UNTOUCHED],
			["alice", () => profile({ cookie: "alice" }), "alice's profile"],
		]);
	},
);

app.it(
	"bob, who has no password, deletes his account by entering its address, and alice, who has one, does not delete hers that way",
	[passwordMemberAs({ alice: "owner" }), signedInAs({ bob: "member" }), notesAndProjects],
	function* ({ deletesAccountNaming, ownersIn, profile }) {
		yield* outcomes([
			[
				"alice's address",
				() => deletesAccountNaming("bob", "alice@example.test"),
				"failed with bad request: Enter bob@example.test to delete your account.",
			],
			["alice, with her own", () => deletesAccountNaming("alice", "alice@example.test"), NO_PASSWORD],
			["his own", () => deletesAccountNaming("bob", " Bob@example.test"), "deleted"],
			["owners", () => ownersIn("notes", "projects"), { notes: ["alice"], projects: ["alice"] }],
			["his session", () => profile({ cookie: "bob" }), REFUSED],
		]);
	},
);

app.it(
	"alice's pending codes go with her account, and those of bob and of mary-alice, whose address ends in alice's, stay",
	[passwordMember("alice", "bob"), pendingCodes("alice", "bob", "mary-alice")],
	function* ({ deletesAccount, storedCodes }) {
		const others = [
			"2fa-otp-bob!",
			"2fa-otp-mary-alice!",
			"change-email-otp-bob:bob-new@example.test",
			"change-email-otp-mary-alice:mary-alice-new@example.test",
			"email-verification-otp-bob@example.test",
			"email-verification-otp-mary-alice@example.test",
			"reset-password:bob-token",
			"reset-password:mary-alice-token",
		];
		const hers = [
			"2fa-otp-alice!",
			"change-email-otp-alice:alice-new@example.test",
			"email-verification-otp-alice@example.test",
			"reset-password:alice-token",
		];
		yield* outcomes([["codes before", storedCodes, expect.arrayContaining([...others, ...hers])]]);

		yield* deletesAccount("alice");

		yield* outcomes([["codes", storedCodes, others]]);
	},
);

app.it(
	"after three wrong passwords even alice's right one is refused for trying too often while bob's is still checked, and ten seconds later hers deletes her account",
	[passwordMember("alice", "bob")],
	function* ({ deletesAccount, timePasses }) {
		yield* outcomes([
			["first", () => deletesAccount("alice", "wrong-password"), INCORRECT],
			["second", () => deletesAccount("alice", "wrong-password"), INCORRECT],
			["third", () => deletesAccount("alice", "wrong-password"), INCORRECT],
			["alice's right password", () => deletesAccount("alice"), "failed with too many requests: Too many attempts. Wait a moment and try again."],
			["bob's wrong password", () => deletesAccount("bob", "wrong-password"), INCORRECT],
		]);

		yield* timePasses("10 seconds");

		yield* outcomes([["alice's right password after the wait", () => deletesAccount("alice"), "deleted"]]);
	},
);

app.it(
	"neither the wrong nor the right password of a deletion stands in a log line or a span while the deletion is traced",
	[passwordMember("alice", "bob")],
	function* ({ deletesAccount, diagnosticMentions, hostStops }) {
		yield* deletesAccount("alice", "alice-mistyped-password");
		yield* deletesAccount("alice");
		yield* hostStops();

		yield* outcomes([
			["the deletion", () => diagnosticMentions("Identity.confirmDeletion"), ["spans"]],
			["the wrong password", () => diagnosticMentions("alice-mistyped-password"), []],
			["the right password", () => diagnosticMentions("alice-current-password"), []],
		]);
	},
);

app.it(
	"bob, the only one who can assign roles, cannot delete his account while alice is there, until she can assign roles too",
	[passwordMemberAs({ alice: "member", bob: "owner" }), notesAndProjects],
	function* ({ becomes, deletesAccount, ownersIn, profile }) {
		yield* outcomes([
			["bob", () => deletesAccount("bob"), LAST_ASSIGNER],
			["bob's session", () => profile({ cookie: "bob" }), "bob's profile"],
			["owners", () => ownersIn("notes", "projects"), UNTOUCHED],
		]);

		yield* becomes("alice", "deputy");

		yield* outcomes([
			["bob, once alice is a deputy", () => deletesAccount("bob"), "deleted"],
			["bob's session after it", () => profile({ cookie: "bob" }), REFUSED],
			["owners after it", () => ownersIn("notes", "projects"), { notes: ["alice"], projects: ["alice"] }],
		]);
	},
);

app.it(
	"once alice has deleted her account, bob, who assigns the roles and is the only one left, deletes his",
	[passwordMemberAs({ alice: "member", bob: "owner" })],
	function* ({ deletesAccount, storedUsers }) {
		yield* outcomes([
			["alice", () => deletesAccount("alice"), "deleted"],
			["bob", () => deletesAccount("bob"), "deleted"],
			["everyone left", () => storedUsers(), []],
		]);
	},
);
