import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { notesApp, signedIn, withoutSessions, wrote } from "#test/notes-app/story.ts";

notesApp.it(
	"a visitor can ask for the app's version but is refused alice's notes, a save, a visit and a page without a sign-in check, by post and by socket, before anything of the app runs",
	[wrote("alice", "Buy milk")],
	function* ({ noticed, reads, readsVersion, savesTheme }) {
		yield* outcomes([
			["notes by post", () => reads("a visitor", "notes", "alice", "post"), "failed with unauthorized"],
			["notes by socket", () => reads("a visitor", "notes", "alice", "socket"), "failed with unauthorized"],
			["save by post", () => savesTheme("a visitor", "dark", "post"), "failed with unauthorized"],
			["save by socket", () => savesTheme("a visitor", "dark", "socket"), "failed with unauthorized"],
			["a visit of their own", () => reads("a visitor", "visit"), "failed with unauthorized"],
			["unguarded page by post", () => reads("a visitor", "unguarded notes", undefined, "post"), "failed with query read denied"],
			["unguarded page by socket", () => reads("a visitor", "unguarded notes", undefined, "socket"), "failed with query read denied"],
			["version by post", () => readsVersion("post"), "notes 1.0"],
			["version by socket", () => readsVersion("socket"), "notes 1.0"],
			["what the app noticed", () => noticed(), ["a visit began for nobody", "a visit began for nobody"]],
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
				[
					"a visit began for alice",
					"the policy decided on alice's notes for alice",
					"alice's notes were read",
					"a visit began for nobody",
					"the policy decided on alice's notes for nobody",
				],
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
	"two people who visit at the same moment each see only themselves, and each visit is prepared once for its policy and its handler, by post and by socket",
	[signedIn("alice", "bob")],
	function* ({ noticed, openings, visitTogether }) {
		const byPost = yield* visitTogether(["alice", "bob"], "post");
		const bySocket = yield* visitTogether(["alice", "bob"], "socket");

		const each = ["alice visits alice as alice", "bob visits bob as bob"];
		yield* outcomes([
			["by post", byPost, each],
			["by socket", bySocket, each],
			["visits prepared", () => noticed(), ["a visit began for alice", "a visit began for bob", "a visit began for alice", "a visit began for bob"]],
			["times the app's own services were built", () => openings(), 1],
		]);
	},
);

notesApp.it(
	"a message that claims bob's cookie, the owner's credential or bob's account still acts as alice, who may not act for bob",
	[signedIn("alice", "bob", "olivia")],
	function* ({ claims, renames, savesTheme }) {
		yield* savesTheme("alice", "light");
		yield* savesTheme("bob", "dark");
		yield* renames("bob", "Bob's plans");

		yield* outcomes([
			["with bob's cookie", () => claims("alice", { cookie: "session=bob" }, "theme"), "alice's theme is light"],
			["with the owner's credential", () => claims("alice", { authorization: "Bearer olivia" }, "title", "bob"), "failed with not your account"],
			["with bob's account", () => claims("alice", { "x-platform-subject": "bob" }, "visit"), "alice visits alice as alice"],
		]);
	},
);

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
