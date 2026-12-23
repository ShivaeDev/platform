import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { notesApp } from "#test/notes-app/story.ts";
import { hasRole, onSecondHost, signedIn, wrote } from "#test/notes-app/traits.ts";

notesApp.it(
	"when alice saves her theme, her tablet on another host shows it, and bob's open view under the same key still shows only his own",
	[signedIn("alice", "alice's tablet", "bob"), onSecondHost("alice's tablet", "bob")],
	function* ({ savesTheme, shown, watches }) {
		yield* savesTheme("bob", "light");
		yield* watches("alice's tablet", "theme");
		yield* watches("bob", "theme");

		yield* savesTheme("alice", "dark");

		yield* outcomes([
			["alice's tablet", () => shown("alice's tablet", "theme"), ["alice's theme is not chosen", "alice's theme is dark"]],
			["bob", () => shown("bob", "theme"), ["bob's theme is light"]],
		]);
	},
);

notesApp.it(
	"alice's open notes follow a list she starts later and every note on it, all over one socket",
	[signedIn("alice"), wrote("alice", "Buy milk")],
	function* ({ shown, socketsOpened, watches, writes }) {
		yield* watches("alice", "notes");

		yield* writes("alice", "Book a flight", "alice's trips");
		yield* outcomes([["with her new list", () => shown("alice", "notes"), ["Buy milk", "Buy milk, Book a flight"]]]);
		yield* writes("alice", "Pack", "alice's trips");

		yield* outcomes([
			["with a later note on it", () => shown("alice", "notes"), ["Buy milk", "Buy milk, Book a flight", "Buy milk, Book a flight, Pack"]],
			["sockets opened", () => socketsOpened("alice"), 1],
		]);
	},
);

notesApp.it(
	"olivia, who may read every note, sees what alice and bob write, while bob is denied it when he asks and when he opens the page",
	[signedIn("alice", "bob", "olivia"), hasRole("olivia", "owner")],
	function* ({ ended, reads, shown, watches, writes }) {
		yield* watches("olivia", "every note");
		yield* watches("bob", "every note");

		yield* writes("alice", "Buy milk");
		yield* outcomes([["olivia, with alice's note", () => shown("olivia", "every note"), ["owner owner: ", "owner owner: Buy milk"]]]);
		yield* writes("bob", "Call mum");

		yield* outcomes([
			["olivia", () => shown("olivia", "every note"), ["owner owner: ", "owner owner: Buy milk", "owner owner: Buy milk, Call mum"]],
			["bob asks", () => reads("bob", "every note"), "failed with query read denied"],
			["bob's page", () => ended("bob", "every note"), ["failed with query read denied"]],
		]);
	},
);

notesApp.it(
	"when olivia may no longer read every note, her open page is denied the next one and shows it again under her new role once she may",
	[signedIn("alice", "olivia"), hasRole("olivia", "owner")],
	function* ({ roleBecomes, shown, watches, writes }) {
		yield* watches("olivia", "every note");
		yield* roleBecomes("olivia", "member");
		yield* writes("alice", "Buy milk");
		yield* outcomes([["without the permission", () => shown("olivia", "every note"), ["owner owner: ", "failed with query read denied"]]]);

		yield* roleBecomes("olivia", "reviewer");
		yield* writes("alice", "Call mum");

		yield* outcomes([
			[
				"with it again",
				() => shown("olivia", "every note"),
				["owner owner: ", "failed with query read denied", "reviewer reviewer: Buy milk, Call mum"],
			],
		]);
	},
);
