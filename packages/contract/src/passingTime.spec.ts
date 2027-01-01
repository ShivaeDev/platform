import { notesApp } from "#test/notes/story.ts";

notesApp.it(
	"each offer leaves the page that alice has open when it ends, also after she saved something that the offers do not show",
	[],
	function* ({ alice }) {
		yield* alice.opens("the offers");
		yield* alice.untilShows("the offers", "eggs, flour");
		yield* alice.writes("Bake a cake");

		yield* alice.timePasses("1 minute");
		yield* alice.untilShows("the offers", "flour");
		yield* alice.timePasses("1 minute");
		yield* alice.untilShows("the offers", "");
	},
);
