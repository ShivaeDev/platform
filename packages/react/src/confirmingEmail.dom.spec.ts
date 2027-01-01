import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { notesApp } from "#test/notes/story.ts";
import { has, hasLink, note, opens, visits } from "#test/notes/traits.ts";

const LINK = "/confirm-email?token=from-the-mail&callbackURL=/notes/1";
const APPROVAL = "/confirm-email?step=approve&token=from-the-mail&callbackURL=/account";
const CONFIRMED = ["Email confirmed"];
const hasMilk = has("alice", note("Buy milk"));
const linkSignsIn = hasLink("alice", "from-the-mail", "and signs in");
const linkConfirms = hasLink("alice", "from-the-mail", "and does not sign in");

for (const [who, given, address, page] of [
	["alice, whom the link signs in,", [linkSignsIn, visits("alice", LINK)], "/notes/1", "Buy milk"],
	["alice, who is signed in already,", [linkConfirms, opens("alice", LINK)], "/notes/1", "Buy milk"],
	["alice, who stays signed out,", [linkConfirms, visits("alice", LINK)], "/sign-in?returnTo=%2Fnotes%2F1", "Sign in"],
] as const) {
	notesApp.it(
		`${who} opens the link in the mail, which is used once, and goes on to the page it names with a notice`,
		[hasMilk, ...given],
		function* ({ alice, theServer }) {
			yield* outcomes([
				["address", () => alice.addressInFull(), address],
				["page", () => alice.page(), page],
				["notices", () => alice.notices(), CONFIRMED],
				["times sent", () => theServer.timesAsked("confirm-email"), 1],
			]);
		},
	);
}

notesApp.it(
	"alice opens the link on another device, signs in there, and is confirmed on the page it names",
	[hasMilk, hasLink("alice", "from-the-mail", "once the password is there"), visits("alice", LINK)],
	function* ({ alice }) {
		yield* outcomes([
			["page", () => alice.page(), "Sign in to confirm your email"],
			[
				"what happened",
				() => alice.region("What happened"),
				"Changing your email? Sign in with the old one. If you don't have an account here, close this page.",
			],
		]);

		yield* alice.presses("Sign in");
		yield* alice.tries("alice");

		yield* outcomes([
			["address", () => alice.addressInFull(), "/notes/1"],
			["notices", () => alice.notices(), CONFIRMED],
		]);
	},
);

notesApp.it(
	"alice approves her new address, reads that the next link waits there, and goes on",
	[linkConfirms, opens("alice", APPROVAL)],
	function* ({ alice }) {
		yield* outcomes([
			["page", () => alice.page(), "Change approved"],
			["what happened", () => alice.region("What happened"), "Now open the link we sent to your new address."],
			["notices", () => alice.notices(), []],
		]);

		yield* alice.presses("Continue");

		expect(yield* alice.address()).toBe("/account");
	},
);

notesApp.it(
	"alice, who is not confirmed yet, opens an old link, and asks for a new one there",
	[linkConfirms, opens("alice", "/confirm-email?token=from-an-old-mail")],
	function* ({ alice }) {
		yield* outcomes([
			["page", () => alice.page(), "This link doesn't work anymore"],
			["what happened", () => alice.region("What happened"), "This link has expired or was already used."],
		]);

		yield* alice.presses("Send confirmation link");

		expect(yield* alice.text()).toContain("We sent a confirmation link to alice@notes.example.");
	},
);

notesApp.it(
	"bob opens the link of alice's mail where he is signed in, and reads that it is for another account",
	[linkSignsIn, opens("bob", LINK)],
	function* ({ bob }) {
		yield* outcomes([
			["page", () => bob.page(), "This link is for another account"],
			["what happened", () => bob.region("What happened"), "Sign out of this account first. Then open the link again."],
			["notices", () => bob.notices(), []],
		]);
	},
);

notesApp.it("an old link leads bob, who is signed out, to sign-in", [visits("bob", "/confirm-email?token=from-an-old-mail")], function* ({ bob }) {
	yield* bob.presses("Continue");

	expect(yield* bob.address()).toBe("/sign-in");
});

notesApp.it(
	"alice, whose link the server did not answer, tries again and is confirmed",
	[hasMilk, linkConfirms, opens("alice", "/account")],
	function* ({ alice, theServer }) {
		yield* theServer.stopsAnswering("confirm-email");
		yield* alice.opensTab(LINK);
		expect(yield* alice.page()).toBe("We couldn't confirm your email");

		yield* theServer.answersAgain();
		yield* alice.presses("Try again");

		yield* outcomes([
			["address", () => alice.address(), "/notes/1"],
			["notices", () => alice.notices(), CONFIRMED],
		]);
	},
);
