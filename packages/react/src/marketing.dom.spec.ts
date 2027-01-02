import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { drawnBy } from "#test/notes/drawnBy.ts";
import { notesApp, onlyInReact } from "#test/notes/story.ts";
import { appHas, has, note, opens, opensTheInstalledApp, pagesFailWith, visits } from "#test/notes/traits.ts";

const OUTAGE = "Your notes are out of reach. Try again in a minute.";
const WELCOME = "Notes for everybody";
const HER_TITLE_BAR =
	drawnBy === "react"
		? { description: "Every note you wrote", title: "Your notes · Notes" }
		: { description: "A place for notes", title: "Your notes · Notes" };
const app = notesApp.traits(appHas("marketing pages"), has("alice", note("Buy milk")));

notesApp.it(
	"a visitor keeps the page the server sent and reads on from it before the app knows who they are, up to a page that needs a right",
	[app, visits("alice", "/")],
	function* ({ alice, theServer }) {
		expect(yield* alice.sentPage()).toStrictEqual({ kept: true, screens: [WELCOME] });

		yield* theServer.holdsNext("session");
		yield* alice.reloads();
		yield* alice.follows("About us");
		expect(yield* alice.page()).toBe("About us");
		yield* theServer.letsGo("session");

		yield* alice.follows("Our figures");
		expect(yield* alice.addressInFull()).toBe("/sign-in?returnTo=%2Fabout%2Ffigures");
		yield* alice.signsInOn("alice");
		yield* outcomes([
			["address", () => alice.address(), "/about/figures"],
			["page", () => alice.page(), "There is no page here"],
		]);
	},
);

onlyInReact(
	"a visitor with an invitation gets a page to join on before the app knows who they are, keeps the name they typed and lands on the invitation",
	[app, visits("alice", "/about")],
	function* ({ alice, theServer }) {
		yield* theServer.holdsNext("session");
		yield* alice.opensTabAndTypesAtOnce("/join/k3Jx-9", "alice");
		yield* theServer.letsGo("session");
		yield* outcomes([
			["sent page", () => alice.sentPage(), { kept: true, screens: ["You are invited"] }],
			["address", () => alice.addressInFull(), "/sign-up?returnTo=%2Fjoin%2Fk3Jx-9"],
			["name", () => alice.field("Name"), "alice"],
		]);

		yield* alice.reloads();
		expect(yield* alice.sentPage()).toStrictEqual({ kept: true, screens: ["Create an account", "You are invited"] });
		yield* alice.follows("Already have an account");
		yield* alice.signsInOn("alice");
		yield* outcomes([
			["address", () => alice.address(), "/join/k3Jx-9"],
			["page", () => alice.page(), "You joined"],
		]);
	},
);

notesApp.it(
	"signed in, she reads the marketing pages without her menu and has her own page at /, which signing out turns back into the marketing home",
	[app, opens("alice", "/about")],
	function* ({ alice }) {
		yield* outcomes([
			["menu", () => alice.links(), []],
			["page", () => alice.page(), "About us"],
			["title bar", () => alice.titleBar(), { description: "Who makes Notes", title: "About Notes" }],
		]);

		yield* alice.follows("Home");
		yield* outcomes([
			["page", () => alice.page(), "Your notes"],
			["title bar", () => alice.titleBar(), HER_TITLE_BAR],
		]);

		yield* alice.presses("Sign out");
		yield* outcomes([
			["address", () => alice.addressInFull(), "/"],
			["page", () => alice.page(), WELCOME],
			["title bar", () => alice.titleBar(), { description: "A place for notes", title: "Notes" }],
		]);
	},
);

notesApp.it(
	"a returning person sees the sent page until her own is there, and the marketing home again if her session is over",
	[app, opens("alice", "/")],
	function* ({ alice, theServer }) {
		yield* theServer.holdsNext("session");
		yield* alice.reloads();
		expect(yield* alice.sentPage()).toMatchObject({ screens: [WELCOME, "Your notes"] });

		yield* theServer.endsTheSessionsOf("alice");
		yield* theServer.letsGo("session");
		expect(yield* alice.page()).toBe(WELCOME);
	},
);

notesApp.it(
	"a person who was signed out elsewhere and opens sign-in gets sign-in at once, and one who is still signed in goes on to her page",
	[app, opens("alice", "/account")],
	function* ({ alice, theServer }) {
		yield* alice.opensTab("/sign-in?returnTo=/account");
		expect(yield* alice.page()).toBe("Your account");

		yield* theServer.endsTheSessionsOf("alice");
		yield* alice.opensTab("/sign-in");

		yield* outcomes([
			["address", () => alice.addressInFull(), "/sign-in"],
			["page", () => alice.page(), "Sign in"],
		]);
	},
);

notesApp.it(
	"a returning person whose own page cannot load goes from the sent page to the failure screen, never to a blank one",
	[appHas("note count in the menu"), pagesFailWith(OUTAGE), app, opens("alice", "/")],
	function* ({ alice, theServer }) {
		yield* theServer.stopsAnswering("list");

		yield* alice.losesStoredData();
		yield* alice.reloads();

		expect(yield* alice.sentPage()).toMatchObject({
			screens: drawnBy === "react" ? [WELCOME, `${OUTAGE} Try again`] : [WELCOME, "Loading…", `Your notes and ${OUTAGE} Try again`],
		});
	},
);

notesApp.it(
	"the app installed on her phone asks to sign in instead of showing the marketing home, and its other pages stay open",
	[app, opensTheInstalledApp("alice")],
	function* ({ alice }) {
		expect(yield* alice.page()).toBe("Your notes");

		yield* alice.presses("Sign out");
		expect(yield* alice.page()).toBe("Sign in");

		yield* alice.opensTab("/");
		expect(yield* alice.addressInFull()).toBe("/sign-in");

		yield* alice.opensTab("/about");
		expect(yield* alice.page()).toBe("About us");
	},
);

notesApp.it(
	"a visitor reads the marketing pages while the server cannot say who anybody is",
	[app, visits("alice", "/")],
	function* ({ alice, theServer }) {
		yield* theServer.stopsAnswering("session");
		yield* alice.reloads();
		expect(yield* alice.page()).toBe(WELCOME);

		yield* alice.follows("About us");

		expect(yield* alice.page()).toBe("About us");
	},
);
