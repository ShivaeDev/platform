import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { app, passwordMember, singleConnectionApp } from "#test/app/story.ts";
import { hooksWriteNotes, registrationTable, signOutDuringRefresh } from "#test/app/transactionTraits.ts";

const ANNOUNCED = ["identity.users", "identity.sessions"];
const OWN = "auth built in the transaction";

app.it(
	"alice who signs up through the running app is stored and announced even when the app's own transaction around it rolls back",
	[registrationTable],
	function* ({ announcedLists, registers, registrations, storedUsers }) {
		yield* outcomes([
			["alice", () => registers("alice", "the running app", "rolls back"), "signed up"],
			["users", () => storedUsers(), ["alice"]],
			["registrations", () => registrations(), []],
			["announced", () => announcedLists(), ANNOUNCED],
		]);
	},
);

app.it(
	"auth that is built in the app's transaction shares its fate: alice, her registration and her notes are stored and announced together, nothing of bob stays when it rolls back, and a refusal of carol leaves the transaction usable",
	[hooksWriteNotes({ refuse: "carol" })],
	function* ({ announcedLists, registers, registrations, storedNotes, storedUsers }) {
		yield* outcomes([
			["alice, and the app commits", () => registers("alice", OWN, "commits"), "signed up"],
			["bob, and the app rolls back", () => registers("bob", OWN, "rolls back"), "signed up"],
			["carol, whom a hook refuses", () => registers("carol", OWN, "commits"), "ACCOUNT_REFUSED"],
			["users", () => storedUsers(), ["alice"]],
			["registrations", () => registrations(), ["alice", "carol"]],
			["notes", () => storedNotes(), ["an account for alice", "the user alice"]],
			["announced", () => announcedLists(), ANNOUNCED],
		]);
	},
);

app.it(
	"what a hook wrote stays when it then refuses the account, while alice's user is rolled back and nothing is announced",
	[hooksWriteNotes({ refuse: "alice" })],
	function* ({ announcedLists, signUp, storedNotes, storedUsers }) {
		yield* outcomes([
			["alice", () => signUp("alice"), "ACCOUNT_REFUSED"],
			["users", () => storedUsers(), []],
			["notes", () => storedNotes(), ["an account for alice"]],
			["announced", () => announcedLists(), []],
		]);
	},
);

app.it(
	"a session that alice signs out of in another tab, while this one refreshes it, is gone for this tab too, and no hook hears of a refresh",
	[signOutDuringRefresh, passwordMember("alice")],
	function* ({ announcedLists, session, storedNotes }) {
		yield* outcomes([
			["alice's session", () => session({ cookie: "alice" }), expect.stringContaining("FAILED_TO_GET_SESSION")],
			["announced", () => announcedLists(), []],
			["notes", () => storedNotes(), []],
		]);
	},
);

singleConnectionApp.it(
	"a numbered migration changes the auth tables, signs alice up and reads her role on the one connection it has",
	[registrationTable],
	function* ({ registersInMigration, registrations, storedUsers }) {
		yield* outcomes([
			["applied migrations", () => registersInMigration("alice"), [[3, "register"]]],
			["users", () => storedUsers(), ["alice"]],
			["registrations", () => registrations(), ["alice, member"]],
		]);
	},
);
