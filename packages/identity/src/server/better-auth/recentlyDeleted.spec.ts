import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { deletedAlbums } from "#test/app/ownedDataTraits.ts";
import { app, signedIn } from "#test/app/story.ts";

app.it(
	"an album that alice deleted a moment ago is in the copy of her data, and goes at once with her account",
	[signedIn("alice", "bob"), ...deletedAlbums],
	function* ({ copyLinkOf, erases, opensCopyLink, ownersIn }) {
		const copy = (yield* opensCopyLink(yield* copyLinkOf("alice"))).text;

		yield* outcomes([
			["the albums in the copy", copy.match(/\w+'s album/gu), ["alice's album"]],
			["erase", () => erases("alice"), "erased"],
			["owners", () => ownersIn("albums_with_deleted"), { "albums_with_deleted": ["bob"] }],
		]);
	},
);
