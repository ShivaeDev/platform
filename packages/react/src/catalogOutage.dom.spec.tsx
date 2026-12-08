import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { CATALOG_OUTAGE } from "#test/catalog-search/openHost.ts";
import { catalogSearch, searchInFlight } from "#test/catalog-search/story.tsx";

catalogSearch.it(
	"a search the catalog keeps timing out shows the outage while it retries, not a search in progress",
	[searchInFlight()],
	function* ({ catalogTimesOut, failureShown, retryStarts, searched, searching, secondsPass }) {
		yield* secondsPass(3);
		yield* searched("lamp shade");
		yield* catalogTimesOut();

		yield* outcomes([
			["failure", () => failureShown(), CATALOG_OUTAGE],
			["search", () => searching(), "idle"],
		]);

		yield* retryStarts();

		yield* outcomes([
			["failure", () => failureShown(), CATALOG_OUTAGE],
			["search", () => searching(), "idle"],
		]);
	},
);
