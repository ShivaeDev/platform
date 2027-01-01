import { Effect } from "effect";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { sendsEmails } from "#test/app/emailTraits.ts";
import { guestsCannotBePrepared, guestsMayTry, robinCannotBeHandedOver } from "#test/app/guestTraits.ts";
import { notesAndProjects } from "#test/app/ownedDataTraits.ts";
import { emailOf } from "#test/app/people.ts";
import { deviceIn, guestApp, passwordMemberAs, signedInAs } from "#test/app/story.ts";

const LIMITED = "TooManyRequests RATE_LIMITED";
const SIGNED_OUT = "failed with unauthorized";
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
	"a member who presses it stays who they are",
	[guestsMayTry, passwordMemberAs({ owner: "owner" }), notesAndProjects],
	function* ({ ownersIn, triesTheApp }) {
		yield* outcomes([
			["the press", () => triesTheApp("owner again", { cookie: "owner" }), "in the app"],
			["whose first notes are there", () => ownersIn("notes"), { notes: ["alice", "bob"] }],
		]);
	},
);

guestApp.it(
	"a visitor from Berlin finds an example that was made in Berlin's time, and the app keeps that time for them",
	[deviceIn("Europe/Berlin"), guestsMayTry, notesAndProjects],
	function* ({ notesOf, preferencesOf, triesTheApp }) {
		yield* triesTheApp("robin");

		yield* outcomes([
			["the example", () => notesOf("robin"), ["Robin's note, made in Europe/Berlin"]],
			["what the app keeps", () => preferencesOf({ cookie: "robin" }), expect.objectContaining({ timezone: "Europe/Berlin" })],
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
	function* ({ oldGuestsGo, ownersIn, profile, triesTheApp, timePasses }) {
		yield* triesTheApp("robin");
		yield* timePasses("23 hours");
		yield* oldGuestsGo();
		yield* outcomes([["the notes before the day is over", () => ownersIn("notes"), { notes: EVERYONE }]]);

		yield* timePasses("1 hour");
		yield* oldGuestsGo();

		yield* outcomes([
			["the notes", () => ownersIn("notes"), { notes: ["alice", "bob"] }],
			["the guest's browser", () => profile({ cookie: "robin" }), SIGNED_OUT],
		]);
	},
);

guestApp.it(
	"a guest whose hand-over fails stays, and the others who are a day old still leave",
	[guestsMayTry, robinCannotBeHandedOver, signedInAs({ alice: "member", bob: "member" }), notesAndProjects],
	function* ({ oldGuestsGo, ownersIn, triesTheApp, timePasses }) {
		yield* triesTheApp("robin");
		yield* timePasses("24 hours");

		yield* oldGuestsGo();

		yield* outcomes([["the notes", () => ownersIn("notes"), { notes: ["alice", "bob", "robin"] }]]);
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

guestApp.it("one address starts five guests an hour", [guestsMayTry, notesAndProjects], function* ({ triesTheApp, timePasses }) {
	yield* outcomes([
		["1", () => triesTheApp("one"), "in the app"],
		["2", () => triesTheApp("two"), "in the app"],
		["3", () => triesTheApp("three"), "in the app"],
		["4", () => triesTheApp("four"), "in the app"],
		["5", () => triesTheApp("five"), "in the app"],
		["6", () => triesTheApp("six"), LIMITED],
	]);

	yield* timePasses("1 hour");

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
