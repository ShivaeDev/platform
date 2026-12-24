import { Effect } from "effect";
import { expect } from "vitest";
import { answered } from "@shivaedev/test-story/server/answers.ts";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { sendsEmails } from "#test/app/emailTraits.ts";
import { guestsCannotBePrepared, guestsMayTry } from "#test/app/guestTraits.ts";
import { signedInAs } from "#test/app/memberTraits.ts";
import { notesAndProjects } from "#test/app/ownedDataTraits.ts";
import { emailOf } from "#test/app/people.ts";
import { guestApp, passwordMemberAs } from "#test/app/story.ts";

const LIMITED = "TooManyRequests RATE_LIMITED";
const SIGNED_OUT = "failed with unauthorized";
const BERLIN = { locale: "de", timezone: "Europe/Berlin", units: "metric" as const };
const EVERYONE = ["Nora", "alice", "bob", "robin"];

guestApp.it(
	"a visitor tries the app with one press: they are in with a note of their own, hold the guests' role, and stay the same guest when they press again",
	[guestsMayTry, notesAndProjects],
	function* ({ accountPageOf, ownersIn, sees, triesTheApp }) {
		yield* outcomes([
			["the press", () => triesTheApp("robin"), "in the app"],
			[
				"who the app sees",
				() => sees({ cookie: "robin" }),
				{ identity: expect.anything(), user: expect.objectContaining({ name: "Robin", permissions: [], role: "guest" }) },
			],
			["the account page", () => accountPageOf("robin"), expect.objectContaining({ hasPassword: false, isGuest: true })],
			["pressed again", () => triesTheApp("robin again", { cookie: "robin" }), "in the app"],
			["the notes", () => ownersIn("notes"), { notes: EVERYONE }],
		]);
	},
);

guestApp.it(
	"a guest is refused by every command, query and live list that does not say it is open to guests, and a member by none",
	[guestsMayTry, signedInAs({ alice: "member" }), notesAndProjects],
	function* ({ copyLinkOf, followedIdentity, greeting, identity, preferencesOf, savesPreferences, triesTheApp }) {
		yield* triesTheApp("robin");

		yield* outcomes([
			["a command", () => answered(copyLinkOf("robin")), "failed with forbidden"],
			["a query", () => identity({ cookie: "robin" }), "failed with query read denied"],
			["a live list", () => followedIdentity({ cookie: "robin" }), "failed with query read denied"],
			["a command open to guests", () => savesPreferences({ cookie: "robin" }, BERLIN), "saved"],
			["a query open to guests", () => preferencesOf({ cookie: "robin" }), expect.objectContaining(BERLIN)],
			["what is open to strangers", () => greeting({ cookie: "robin" }), "hello robin"],
			["a member's command", () => answered(copyLinkOf("alice")), expect.not.stringContaining("failed")],
			["a member's query", () => identity({ cookie: "alice" }), { id: expect.any(String) }],
			["a member's live list", () => followedIdentity({ cookie: "alice" }), "answered"],
		]);
	},
);

guestApp.it(
	"a guest and the people made up for them count nowhere among the app's people, and nobody can be given the guests' role",
	[guestsMayTry, passwordMemberAs({ owner: "owner" }), notesAndProjects],
	function* ({ accountHolders, addressesOf, pagesThroughSessions, people, rolesToGive, triesTheApp }) {
		yield* triesTheApp("robin");

		yield* outcomes([
			["the people", () => people(), ["owner is owner"]],
			["who has an account", () => accountHolders("robin", "Nora", "owner"), ["owner"]],
			["who gets a message", () => addressesOf("robin", "Nora", "owner"), ["no address", "no address", emailOf("owner")]],
			["the roles to give", () => rolesToGive(), ["member", "accountant", "editor", "deputy", "owner"]],
			["the sessions", () => pagesThroughSessions({ cookie: "owner" }, () => Effect.void), ["owner"]],
		]);
	},
);

guestApp.it(
	"after a day a guest leaves with everybody made up for them and all they own, and members stay",
	[guestsMayTry, signedInAs({ alice: "member", bob: "member" }), notesAndProjects],
	function* ({ oldGuestsGo, ownersIn, profile, triesTheApp, windowsPass }) {
		yield* triesTheApp("robin");
		yield* windowsPass("23 hours");
		yield* oldGuestsGo();
		yield* outcomes([["the notes before the day is over", () => ownersIn("notes"), { notes: EVERYONE }]]);

		yield* windowsPass("1 hour");
		yield* oldGuestsGo();

		yield* outcomes([
			["the notes", () => ownersIn("notes"), { notes: ["alice", "bob"] }],
			["the guest's browser", () => profile({ cookie: "robin" }), SIGNED_OUT],
		]);
	},
);

guestApp.it(
	"a guest whose first data could not be made is not let in",
	[guestsMayTry, guestsCannotBePrepared],
	function* ({ sessionHolders, triesTheApp }) {
		yield* outcomes([
			["the press", () => triesTheApp("robin"), "AuthUnavailable UNKNOWN"],
			["who is signed in", () => sessionHolders(), []],
		]);
	},
);

guestApp.it("one address starts five guests an hour", [guestsMayTry, notesAndProjects], function* ({ triesTheApp, windowsPass }) {
	yield* outcomes([
		["1", () => triesTheApp("one"), "in the app"],
		["2", () => triesTheApp("two"), "in the app"],
		["3", () => triesTheApp("three"), "in the app"],
		["4", () => triesTheApp("four"), "in the app"],
		["5", () => triesTheApp("five"), "in the app"],
		["6", () => triesTheApp("six"), LIMITED],
	]);

	yield* windowsPass("1 hour");

	yield* outcomes([["an hour later", () => triesTheApp("seven"), "in the app"]]);
});

guestApp.it(
	"no mail is sent to the address of a guest",
	[guestsMayTry, sendsEmails(), notesAndProjects],
	function* ({ asksToResetGuest, sentEmails, triesTheApp }) {
		yield* triesTheApp("robin");

		yield* outcomes([
			["the answer", () => asksToResetGuest("robin"), 200],
			["the mails", () => sentEmails(), []],
		]);
	},
);
