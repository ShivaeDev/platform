import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { notesApp } from "#test/notes/story.ts";
import { has, isAdmin, note, opens, visits } from "#test/notes/traits.ts";

const hasMilk = has("alice", note("Buy milk", "1 litre"));

for (const [asked, landing, page] of [
	["/notes/1?from=mail#text", "/notes/1?from=mail#text", "Buy milk"],
	["/sign-in", "/", "Your notes"],
	["/sign-in?returnTo=https://elsewhere.example/notes/1", "/", "Your notes"],
] as const) {
	notesApp.it(`alice, who opened ${asked} signed out, is at ${landing} once she signed in`, [hasMilk, visits("alice", asked)], function* ({ alice }) {
		expect(yield* alice.page()).toBe("Sign in");

		yield* alice.signsInOn("alice");

		yield* outcomes([
			["address", () => alice.addressInFull(), landing],
			["page", () => alice.page(), page],
		]);
	});
}

notesApp.it(
	"alice has the app open twice, signs in on one page, and the other knows her at once",
	[hasMilk, visits("alice", "/help"), visits("alice", "/")],
	function* ({ alice }) {
		yield* alice.signsInOn("alice");

		yield* alice.switchesTab();

		expect(yield* alice.text()).toContain("You have 1 notes.");
	},
);

notesApp.it("a sign-in that is refused says why, and the next one works", [hasMilk, visits("alice", "/notes/1")], function* ({ alice }) {
	yield* alice.tries("carol");
	yield* outcomes([
		["page", () => alice.page(), "Sign in"],
		["why", () => alice.region("Sign-in"), "We do not know carol."],
	]);

	yield* alice.tries("alice");

	expect(yield* alice.page()).toBe("Buy milk");
});

for (const [asked, landing, page] of [
	["/sign-in?returnTo=/notes/1", "/notes/1", "Buy milk"],
	["/sign-up", "/", "Your notes"],
] as const) {
	notesApp.it(`alice, who is signed in already, opens ${asked} and is at ${landing}`, [hasMilk, opens("alice", asked)], function* ({ alice }) {
		yield* outcomes([
			["address", () => alice.address(), landing],
			["page", () => alice.page(), page],
		]);
	});
}

notesApp.it(
	"a page for admins opens from the menu of bob, who is one, and is not there for alice, whose menu does not offer it",
	[isAdmin("bob"), opens("bob", "/"), opens("alice", "/everything")],
	function* ({ alice, bob }) {
		yield* bob.follows("Everybody's notes");
		yield* outcomes([
			["alice's address", () => alice.address(), "/everything"],
			["alice's menu", () => alice.links(), ["All notes", "Notebooks", "Your account"]],
			["alice's page", () => alice.page(), "There is no page here"],
			["bob's page", () => bob.page(), "Everybody's notes"],
		]);
	},
);

notesApp.it(
	"alice types who she is on the sign-up page, remembers that she has an account, and the sign-in page knows it already",
	[hasMilk, visits("alice", "/sign-up")],
	function* ({ alice }) {
		yield* alice.types("Name", "alice");
		yield* alice.follows("Already have an account");
		expect(yield* alice.addressInFull()).toBe("/sign-in?returnTo=");

		yield* alice.presses("Sign in");

		expect(yield* alice.page()).toBe("Your notes");
	},
);
