import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { drawnBy, OPENING, UNREACHED } from "#test/notes/drawnBy.ts";
import { notesApp } from "#test/notes/story.ts";
import { appHas, has, note, opens, opensTheInstalledApp, visits } from "#test/notes/traits.ts";

const hasMilk = has("alice", note("Buy milk", "1 litre"));
const milkIsOpen = notesApp.traits(hasMilk, opens("alice", "/notes/1"));

notesApp.it(
	"after the server ended her session her next click leads to sign-in, once, and signing in opens the page she had clicked",
	[hasMilk, opens("alice", "/")],
	function* ({ alice, theServer }) {
		const checks = yield* theServer.timesAsked("session");
		yield* theServer.endsTheSessionsOf("alice");

		yield* alice.follows("Buy milk");
		yield* outcomes([
			["address", () => alice.addressInFull(), "/sign-in?returnTo=%2Fnotes%2F1"],
			["checks", () => theServer.timesAsked("session"), checks + 1],
			["page", () => alice.page(), "Sign in"],
		]);

		yield* alice.signsInOn("alice");
		expect(yield* alice.editor()).toStrictEqual({ status: "All changes saved", text: "1 litre", title: "Buy milk" });
	},
);

notesApp.it(
	"a page the server refuses twice although her session goes on shows sign-in without her menu, and Back opens her page again",
	[hasMilk, opens("alice", "/account")],
	function* ({ alice, theServer }) {
		const checks = yield* theServer.timesAsked("session");
		yield* theServer.doubtsTheSessionsOf("alice");
		yield* alice.follows("All notes");
		yield* alice.reconnects();
		yield* outcomes([
			["checks", () => theServer.timesAsked("session"), checks + 1],
			["menu", () => alice.links(), []],
			["page", () => alice.page(), "Sign in"],
		]);

		yield* alice.goesBack();
		expect(yield* alice.page()).toBe("Your account");
	},
);

notesApp.it(
	"a page the server refuses again leads to sign-in, also when nobody could say whether her session goes on",
	[hasMilk, opens("alice", "/account")],
	function* ({ alice, theServer }) {
		yield* theServer.endsTheSessionsOf("alice");
		yield* theServer.stopsAnswering("session");
		yield* alice.follows("All notes");
		if (drawnBy === "effect-ui") {
			yield* alice.presses("Try again");
		}
		yield* alice.waits("2 seconds");

		expect(yield* alice.page()).toBe("Sign in");
	},
);

notesApp.it(
	"a save that finds her session over keeps her words until the app knows, and then asks her to sign in",
	[milkIsOpen],
	function* ({ alice, theServer }) {
		yield* alice.types("Title", "Buy oat milk");
		yield* theServer.endsTheSessionsOf("alice");
		yield* theServer.holdsNext("session");

		yield* alice.presses("Save");
		expect(yield* alice.editor()).toStrictEqual({ status: "Unsaved changes", text: "1 litre", title: "Buy oat milk" });

		yield* theServer.letsGo("session");
		expect(yield* alice.addressInFull()).toBe("/sign-in?returnTo=%2Fnotes%2F1");
	},
);

notesApp.it(
	"signed out on another device, she is signed out here once she comes back to the app",
	[opens("alice", "/account")],
	function* ({ alice, theServer }) {
		const checks = yield* theServer.timesAsked("session");
		yield* theServer.endsTheSessionsOf("alice");
		expect(yield* alice.page()).toBe("Your account");

		yield* alice.comesBack();

		yield* outcomes([
			["address", () => alice.addressInFull(), "/sign-in?returnTo=%2Faccount"],
			["checks", () => theServer.timesAsked("session"), checks + 1],
		]);
	},
);

notesApp.it(
	"signed out on another device, her open page asks her to sign in at the next change to her notes without her doing anything",
	[milkIsOpen],
	function* ({ alice, alicesPhone, theServer }) {
		yield* theServer.endsTheSessionsOf("alice");
		yield* alicesPhone.saves(1, { text: "2 litres" });

		yield* alice.isAskedToSignIn();
		expect(yield* alice.addressInFull()).toBe("/sign-in?returnTo=%2Fnotes%2F1");
	},
);

notesApp.it(
	"signed out elsewhere while the app on her phone is open, she is asked to sign in once a deploy has cut its connection",
	[hasMilk, opensTheInstalledApp("alice")],
	function* ({ alice, theServer }) {
		yield* theServer.endsTheSessionsOf("alice");

		yield* theServer.deploys("second");

		expect(yield* alice.page()).toBe("Sign in");
	},
);

notesApp.it(
	"a page for everybody shows a visitor what needs no session, and asks once who they are",
	[visits("alice", "/help")],
	function* ({ alice, theServer }) {
		yield* outcomes([
			["address", () => alice.address(), "/help"],
			["checks", () => theServer.timesAsked("session"), 1],
			["text", () => alice.text(), expect.stringContaining("How it worksSign in to see your notes.")],
		]);
	},
);

notesApp.it(
	"a visitor who comes back while the app cannot ask who they are keeps the page they had",
	[visits("alice", "/account")],
	function* ({ alice, theServer }) {
		yield* theServer.stopsAnswering("session");

		yield* alice.comesBack();
		yield* alice.waits("2 seconds");

		expect(yield* alice.page()).toBe("Sign in");
	},
);

notesApp.it(
	"rights she got and lost while the app was open count once she comes back to it, and what she had typed stays",
	[opens("alice", "/")],
	function* ({ alice, theServer }) {
		yield* alice.types("New note", "Buy milk");
		yield* theServer.makesAdmin("alice", true);
		yield* alice.comesBack();
		expect(yield* alice.field("New note")).toBe("Buy milk");
		yield* alice.follows("Everybody's notes");
		expect(yield* alice.page()).toBe("Everybody's notes");

		yield* theServer.makesAdmin("alice", false);
		yield* alice.comesBack();
		yield* outcomes([
			["address", () => alice.address(), "/everything"],
			["page", () => alice.page(), "There is no page here"],
		]);
	},
);

notesApp.it("an app opened without a connection opens her page as soon as there is one", [hasMilk, opens("alice", "/")], function* ({ alice }) {
	yield* alice.losesTheConnection();
	yield* alice.losesStoredData();
	yield* alice.reloads();
	expect(yield* alice.page()).toBe(OPENING);

	yield* alice.getsBackOnline();

	expect(yield* alice.list()).toStrictEqual(["Buy milk in Home"]);
});

notesApp.it(
	"an app opened while the server is out of reach opens by itself once it answers",
	[hasMilk, opens("alice", "/")],
	function* ({ alice, theServer }) {
		const checks = yield* theServer.timesAsked("session");
		yield* theServer.stopsAnswering("session");
		yield* alice.losesStoredData();
		yield* alice.reloads();
		yield* outcomes([
			["checks", () => theServer.timesAsked("session"), checks + 1],
			["page", () => alice.page(), UNREACHED],
		]);

		yield* theServer.answersAgain();
		yield* alice.waits("2 seconds");

		expect(yield* alice.list()).toStrictEqual(["Buy milk in Home"]);
	},
);

notesApp.it(
	"an app opened while the server is out of reach says so on its own failure screen",
	[appHas("failure screen"), hasMilk, opens("alice", "/")],
	function* ({ alice, theServer }) {
		yield* theServer.stopsAnswering("session");
		yield* alice.losesStoredData();
		yield* alice.reloads();

		expect(yield* alice.page()).toBe("The app is having a bad day");
	},
);
