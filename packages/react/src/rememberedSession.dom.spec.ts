import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { notesApp } from "#test/notes/story.ts";
import { has, isAdmin, note, opens } from "#test/notes/traits.ts";

const appRemembers = notesApp.traits(has("alice", note("Buy milk")), has("bob", note("Call mum")));
const EVERYBODYS = "Everybody's notes";

notesApp.it(
	"a returning person sees her page before the server has said who she is, and its answer refreshes her rights",
	[appRemembers, isAdmin("alice"), opens("alice", "/")],
	function* ({ alice, theServer }) {
		yield* theServer.makesAdmin("alice", false);
		yield* theServer.holdsNext("session");

		yield* alice.reloads();
		yield* outcomes([
			["links", () => alice.links(), expect.arrayContaining([EVERYBODYS])],
			["list", () => alice.list(), ["Buy milk in Home"]],
		]);

		yield* theServer.letsGo("session");
		yield* outcomes([
			["links", () => alice.links(), expect.not.arrayContaining([EVERYBODYS])],
			["list", () => alice.list(), ["Buy milk in Home"]],
		]);
	},
);

notesApp.it(
	"the browser of a person who was signed out elsewhere shows sign-in and forgets her once the server has said so",
	[appRemembers, opens("alice", "/account")],
	function* ({ alice, theServer }) {
		yield* theServer.endsTheSessionsOf("alice");
		yield* theServer.holdsNext("session");
		yield* alice.reloads();
		expect(yield* alice.page()).toBe("Your account");

		yield* theServer.letsGo("session");

		yield* outcomes([
			["page", () => alice.page(), "Sign in"],
			["remembered", () => alice.remembered(), null],
		]);
	},
);

notesApp.it(
	"when somebody else has signed in since, the browser goes from her page to theirs",
	[appRemembers, isAdmin("alice"), opens("alice", "/")],
	function* ({ bob, theServer }) {
		yield* bob.takesOverTheBrowserOf("alice");
		yield* theServer.holdsNext("session");
		yield* bob.reloads();
		expect(yield* bob.links()).toContain(EVERYBODYS);

		yield* theServer.letsGo("session");

		yield* outcomes([
			["links", () => bob.links(), expect.not.arrayContaining([EVERYBODYS])],
			["list", () => bob.list(), ["Call mum in Home"]],
			["remembered", () => bob.remembered(), expect.stringContaining('"id":"bob"')],
		]);
	},
);

notesApp.it(
	"signing out makes the browser forget her even if the server then no longer says who is signed in",
	[appRemembers, opens("alice", "/")],
	function* ({ alice, theServer }) {
		yield* theServer.stopsAnswering("session");
		yield* alice.presses("Sign out");
		expect(yield* alice.remembered()).toBeNull();

		yield* alice.reloads();
		expect(yield* alice.page()).toBe("Something went wrong. Try again. Retry");
	},
);

notesApp.it(
	"after an update that remembers more about her than the older app did, she starts as on a first visit",
	[appRemembers, opens("alice", "/")],
	function* ({ alice, theServer }) {
		yield* alice.closesTheTab();
		yield* alice.lastUsedAnOlderApp();
		yield* theServer.holdsNext("session");
		yield* alice.opensTab("/");
		expect(yield* alice.page()).toBe("Checking your session…");

		yield* theServer.letsGo("session");

		yield* outcomes([
			["list", () => alice.list(), ["Buy milk in Home"]],
			["remembered", () => alice.remembered(), expect.stringContaining('"email":"alice@notes.example"')],
		]);
	},
);

notesApp.it(
	"the browser keeps who she is until her session would have ended, and never what would sign somebody in",
	[appRemembers, opens("alice", "/")],
	function* ({ alice, theApp, theServer }) {
		expect(JSON.parse((yield* alice.remembered()) ?? "")).toStrictEqual({
			session: { expiresAt: "1970-01-01T01:00:00.000Z", id: "alice session 1" },
			user: { email: "alice@notes.example", emailVerified: true, id: "alice", name: "alice", permissions: [] },
		});

		yield* alice.closesTheTab();
		yield* theApp.isClosedFor("1 hour");
		yield* theServer.holdsNext("session");
		yield* alice.opensTab("/");

		yield* outcomes([
			["page", () => alice.page(), "Checking your session…"],
			["remembered", () => alice.remembered(), null],
		]);
	},
);

notesApp.it(
	"a page that reads her name from the session shows the new one once the app has checked the session, without a reload",
	[opens("alice", "/account")],
	function* ({ alice, theServer }) {
		yield* outcomes([["before", () => alice.readsHerName(), "alice"]]);

		yield* theServer.renames("alice", "Alice Liddell");
		yield* alice.comesBack();

		yield* outcomes([["after", () => alice.readsHerName(), "Alice Liddell"]]);
	},
);
