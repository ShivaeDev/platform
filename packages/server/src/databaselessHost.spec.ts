import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { notesApp } from "#test/notes-app/story.ts";
import { signedIn, withoutDatabase } from "#test/notes-app/traits.ts";

notesApp.it(
	"without a database alice's open visit shows its answer and stays open, a visitor is refused it, and the health says that there is no database",
	[signedIn("alice"), withoutDatabase],
	function* ({ asksFor, reads, visitConnection, watches }) {
		yield* watches("alice", "visit");

		yield* outcomes([
			["alice asks again", () => reads("alice", "visit"), "alice visits alice as alice"],
			["her open page, which hears the host over the same socket", () => visitConnection("alice"), "live"],
			["a visitor", () => reads("a visitor", "visit"), "failed with unauthorized"],
			["the health", () => asksFor("/health"), { cached: "no-store", status: 503 }],
		]);
	},
);
