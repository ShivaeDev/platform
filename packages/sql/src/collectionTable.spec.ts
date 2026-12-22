import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { collectionTable } from "#test/collectionTable.ts";

collectionTable.it(
	"a repository given only its collection takes its table, its id and its span names from it",
	[],
	function* ({ announcedKeys, found, repositorySpans, save, storedRows }) {
		const bookmark = { url: "https://effect.website", userId: "alice" };

		yield* save("alice", "https://effect.website");

		yield* outcomes([
			["rows in the collection's table", () => storedRows(), [bookmark]],
			["read by id", () => found("https://effect.website"), bookmark],
			["announced keys", () => announcedKeys(), ['["bucket","bookmarks","userId","alice"]', "bookmarks", "bookmarks:1"]],
			["spans", () => repositorySpans(), ["bookmarks.insert", "bookmarks.findById"]],
		]);
	},
);
