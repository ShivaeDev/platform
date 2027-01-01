import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { app, signedInAs } from "#test/app/story.ts";

app.it(
	"an editor whose right to read other desks ends on the first of December loses bob's open desk at that moment, although nobody writes",
	[signedInAs({ bob: "guest", erin: "editor" })],
	function* ({ followsDeskOf, readsDeskOf, streamEndings, timePasses }) {
		yield* followsDeskOf({ cookie: "erin" }, "bob");
		yield* timePasses("27 days");
		yield* outcomes([
			["a new request", () => readsDeskOf({ cookie: "erin" }, "bob"), "failed with not your notes"],
			["the desk she had open", () => streamEndings(), { "bob's desk": "failed with not your notes" }],
		]);
	},
);
