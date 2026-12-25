import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { notesApp } from "#test/notes-app/story.ts";
import { servesSite, signedIn, withoutSessions, wrote } from "#test/notes-app/traits.ts";

notesApp.it(
	"a visitor can ask which page the app serves now but is refused alice's notes, a save, a visit and a page without a sign-in check, by post and by socket, before anything of the app runs",
	[servesSite, wrote("alice", "Buy milk")],
	function* ({ noticed, reads, readsServedPage, savesTheme }) {
		yield* outcomes([
			["notes by post", () => reads("a visitor", "notes", "alice", "post"), "failed with unauthorized"],
			["notes by socket", () => reads("a visitor", "notes", "alice", "socket"), "failed with unauthorized"],
			["save by post", () => savesTheme("a visitor", "dark", "post"), "failed with unauthorized"],
			["save by socket", () => savesTheme("a visitor", "dark", "socket"), "failed with unauthorized"],
			["a visit of their own", () => reads("a visitor", "visit"), "failed with unauthorized"],
			["unguarded page by post", () => reads("a visitor", "unguarded notes", undefined, "post"), "failed with query read denied"],
			["unguarded page by socket", () => reads("a visitor", "unguarded notes", undefined, "socket"), "failed with query read denied"],
			["the script of the app's page by post", () => readsServedPage("post"), "/assets/app-a1b2c3d4.js"],
			["the script of the app's page by socket", () => readsServedPage("socket"), "/assets/app-a1b2c3d4.js"],
			["what the app noticed", () => noticed(), []],
		]);
	},
);

notesApp.it(
	"alice's published notes ask their policy once, with alice when she reads them and with nobody for a visitor, who is denied",
	[signedIn("alice"), wrote("alice", "Buy milk")],
	function* ({ noticed, reads }) {
		yield* outcomes([
			["alice", () => reads("alice", "published notes"), "Buy milk"],
			["a visitor", () => reads("a visitor", "published notes", "alice"), "failed with query read denied"],
			[
				"what the app noticed",
				() => noticed(),
				["the policy decided on alice's notes for alice", "alice's notes were read", "the policy decided on alice's notes for nobody"],
			],
		]);
	},
);

notesApp.it(
	"bob is denied alice's notes by post, by socket and on his phone, before they are read, while alice reads them",
	[signedIn("alice", "bob", "bob's phone"), wrote("alice", "Buy milk")],
	function* ({ notesRead, reads }) {
		yield* outcomes([
			["bob by post", () => reads("bob", "notes", "alice", "post"), "failed with query read denied"],
			["bob by socket", () => reads("bob", "notes", "alice", "socket"), "failed with query read denied"],
			["bob on his phone", () => reads("bob's phone", "notes", "alice"), "failed with query read denied"],
			["notes read for bob", () => notesRead(), []],
			["alice", () => reads("alice", "notes"), "Buy milk"],
		]);
	},
);

notesApp.it(
	"two people who visit at the same moment each see only themselves, by post and by socket, and the app builds its own services once",
	[signedIn("alice", "bob")],
	function* ({ openings, visitTogether }) {
		const byPost = yield* visitTogether(["alice", "bob"], "post");
		const bySocket = yield* visitTogether(["alice", "bob"], "socket");

		const each = ["alice visits alice as alice", "bob visits bob as bob"];
		yield* outcomes([
			["by post", byPost, each],
			["by socket", bySocket, each],
			["times the app's own services were built", () => openings(), 1],
		]);
	},
);

notesApp.it("alice sees which account she signs in with, and a visitor sees none", [signedIn("alice")], function* ({ callsTogether }) {
	const accounts = [{ tag: "signInAccounts.mine" }];
	yield* outcomes([
		["alice's accounts", () => callsTogether(accounts, "alice"), { body: expect.stringContaining("alice signs in with github alice-1") }],
		["a visitor's accounts", () => callsTogether(accounts, "nobody"), { body: expect.stringContaining('"_tag":"Unauthorized"') }],
	]);
});

notesApp.it("a visit whose message names bob's account is still alice's own", [signedIn("alice", "bob")], function* ({ claims }) {
	expect(yield* claims("alice", "bob", "visit")).toBe("alice visits alice as alice");
});

notesApp.it(
	"when the app has no sessions, a visit that belongs to a person is refused as unauthorized",
	[withoutSessions],
	function* ({ noticed, reads }) {
		yield* outcomes([
			["alice's journal", () => reads("alice", "journal"), "failed with unauthorized"],
			["what the app noticed", () => noticed(), []],
		]);
	},
);
