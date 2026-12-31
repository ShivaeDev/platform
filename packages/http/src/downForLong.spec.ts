import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { answers, outsideApi, recovers } from "#test/outside-api/story.ts";

outsideApi.it(
	"an API that has been down for 15 minutes becomes one error, and another only after it answered in between",
	[answers("/foods/oats", 503, {})],
	function* ({ errorsLogged, looksUp, story, timePasses }) {
		const lasting = ["foods has been down for more than 15 minutes"];
		yield* looksUp("oats");
		yield* timePasses("14 minutes");
		yield* looksUp("oats");
		yield* looksUp("oats");
		yield* outcomes([["after 14 minutes", () => errorsLogged(), []]]);

		yield* timePasses("1 minute");
		yield* looksUp("oats");
		yield* timePasses("1 hour");
		yield* looksUp("oats");
		yield* outcomes([["after an hour", () => errorsLogged(), lasting]]);

		yield* story.apply([recovers("/foods/oats")]);
		yield* looksUp("oats");
		yield* story.apply([answers("/foods/oats", 503, {})]);
		yield* looksUp("oats");
		yield* outcomes([["at the start of the next outage", () => errorsLogged(), lasting]]);
	},
);

outsideApi.it("two failures a day apart are no lasting outage", [answers("/foods/oats", 503, {})], function* ({ errorsLogged, looksUp, timePasses }) {
	yield* looksUp("oats");
	yield* timePasses("1 day");
	yield* looksUp("oats");

	yield* outcomes([["errors", () => errorsLogged(), []]]);
});
