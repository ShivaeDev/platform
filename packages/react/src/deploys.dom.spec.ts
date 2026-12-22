import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { notesApp } from "#test/notes/story.ts";
import { appHas, has, note, opens } from "#test/notes/traits.ts";

notesApp.it(
	"a page that is open while the app is deployed says that a new version is here, until she reloads into it",
	[appHas("word of a new version"), has("alice", note("Buy milk")), opens("alice", "/")],
	function* ({ alice, theServer }) {
		yield* outcomes([["before", () => alice.region("New version"), ""]]);

		yield* theServer.deploys("second");
		yield* outcomes([
			["word of it", () => alice.region("New version"), "The second version is here. Reload to use it."],
			["list", () => alice.list(), ["Buy milk in Home"]],
		]);

		yield* alice.reloads();
		yield* outcomes([["after the reload", () => alice.region("New version"), ""]]);
	},
);
