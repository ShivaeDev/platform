import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { notesApp } from "#test/notes-app/story.ts";
import { signedIn, withoutDatabase } from "#test/notes-app/traits.ts";

notesApp.it(
	"without a database alice's open visit shows its answer and stays open, and a visitor is refused it",
	[signedIn("alice"), withoutDatabase],
	function* ({ reads, seen, socketsOpened, watches }) {
		yield* watches("alice", "visit");

		yield* outcomes([
			["alice asks again", () => reads("alice", "visit"), "alice visits alice as alice"],
			["still on her page", () => seen("alice", "visit"), ["alice visits alice as alice"]],
			["sockets opened", () => socketsOpened("alice"), 1],
			["a visitor", () => reads("a visitor", "visit"), "failed with unauthorized"],
		]);
	},
);
