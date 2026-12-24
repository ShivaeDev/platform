import { Effect } from "effect";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { backInBrowser } from "#test/back/inBrowser.tsx";

backInBrowser.it(
	"back closes an open sheet and stays on its page, and the next back leaves the page",
	[],
	function* ({ click, follow, goesBack, shows }) {
		yield* follow("Food");
		yield* click("Add");

		yield* outcomes([
			["with the sheet", () => shows(), ["Food", "Add food"]],
			["after one back", () => Effect.andThen(goesBack(), shows()), ["Food"]],
			["after two", () => Effect.andThen(goesBack(), shows()), ["Today"]],
		]);
	},
);

backInBrowser.it(
	"a sheet with its own step in the history closes with its button and with back, and its page stays",
	[],
	function* ({ click, follow, goesBack, shows }) {
		yield* follow("Food");
		yield* follow("Soup");

		yield* outcomes([
			["with the sheet", () => shows(), ["Food", "Soup"]],
			["after Close", () => Effect.andThen(click("Close"), shows()), ["Food"]],
			["after it is open again and back", () => Effect.andThen(Effect.andThen(follow("Soup"), goesBack()), shows()), ["Food"]],
		]);
	},
);
