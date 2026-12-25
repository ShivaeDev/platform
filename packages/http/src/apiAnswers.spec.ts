import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { answers, answersText, keepsAnswers, outsideApi, recovers } from "#test/outside-api/story.ts";

const OATS = { energy: 379, name: "oats" };
const APPLES = { energy: 52, name: "apples" };

outsideApi.it(
	"an app reads a food it asks for, reads an unknown food as absent, and fails when it changes an unknown food",
	[],
	function* ({ changes, looksUp }) {
		yield* outcomes([
			["known food", () => looksUp("oats"), OATS],
			["unknown food", () => looksUp("unicorn"), "no such food"],
			["change of a known food", () => changes("/foods/oats", { name: "oats" }), OATS],
			["change of an unknown food", () => changes("/foods/unicorn", { name: "horse" }), "status 404"],
		]);
	},
);

outsideApi.it(
	"a command is accepted whatever its answer holds, and fails when it is refused or sent to a login page, which is never opened",
	[
		answersText("/promote/empty", 204, "", "nothing"),
		answersText("/promote/page", 201, "<html>".repeat(1000), "a page of 6000 bytes"),
		answers("/promote/refused", 409, { error: "busy" }),
		answersText("/promote/expired", 302, "", "a redirect to /login", { location: "/login" }),
		answers("/login", 200, "Please sign in"),
	],
	function* ({ commands, requests }) {
		yield* outcomes([
			["empty answer", () => commands("/promote/empty"), "accepted"],
			["page", () => commands("/promote/page"), "accepted"],
			["refusal", () => commands("/promote/refused"), "status 409"],
			["login page", () => commands("/promote/expired"), "status 302"],
			["requests", requests, ["POST /promote/empty", "POST /promote/page", "POST /promote/refused", "POST /promote/expired"]],
		]);
	},
);

outsideApi.it(
	"an answer that breaks its promise fails as decode, and a broken field that the app marked optional reads as missing",
	[answers("/foods/nameless", 200, { energy: 1 }), answers("/foods/rice", 200, { energy: "a lot", name: "rice" })],
	function* ({ looksUp }) {
		const rice = yield* looksUp("rice");

		yield* outcomes([
			["food without its name", () => looksUp("nameless"), "decode"],
			["food with a broken energy", JSON.stringify(rice), '{"name":"rice"}'],
		]);
	},
);

outsideApi.it(
	"an app that keeps answers for a minute asks the API once in that minute for a known food, an unknown food and a search",
	[keepsAnswers],
	function* ({ looksUp, requests, searches, timePasses }) {
		const asked = ["GET /foods/oats", "GET /foods/unicorn", "POST /foods/search"];
		yield* looksUp("oats");
		yield* looksUp("unicorn");
		yield* searches({ query: "oat" });

		yield* outcomes([
			["known food again", () => looksUp("oats"), OATS],
			["unknown food again", () => looksUp("unicorn"), "no such food"],
			["search again", () => searches({ query: "oat" }), OATS],
			["requests in the first minute", requests, asked],
		]);

		yield* timePasses("1 minute");
		yield* looksUp("oats");
		yield* outcomes([["requests after it", requests, [...asked, "GET /foods/oats"]]]);
	},
);

outsideApi.it(
	"an app that keeps answers never gives one question the answer to another",
	// The addresses of the foods 8t and fj have the same hash.
	[answers("/foods/8t", 200, { name: "8t" }), answers("/foods/fj", 200, { name: "fj" }), keepsAnswers],
	function* ({ looksUp, looksUpEnergy, looksUpPage, requests, searches, searchesSeen }) {
		yield* searches({ query: "oat" });
		yield* searches({ query: "rye" });
		yield* searches({ query: "oat" }, "de");

		yield* outcomes([
			["oats", () => looksUp("oats"), OATS],
			["only the energy of oats", () => looksUpEnergy("oats"), { energy: 379 }],
			["apples", () => looksUp("apples"), APPLES],
			["food 8t", () => looksUp("8t"), { name: "8t" }],
			["food fj", () => looksUp("fj"), { name: "fj" }],
			["oats of page 1", () => looksUpPage("oats", "1"), OATS],
			["oats of page 2", () => looksUpPage("oats", "2"), OATS],
			["searches", searchesSeen, ['en {"query":"oat"}', 'en {"query":"rye"}', 'de {"query":"oat"}']],
			[
				"lookups",
				requests,
				[
					...Array.from({ length: 3 }, () => "POST /foods/search"),
					"GET /foods/oats",
					"GET /foods/oats",
					"GET /foods/apples",
					"GET /foods/8t",
					"GET /foods/fj",
					"GET /foods/oats?page=1",
					"GET /foods/oats?page=2",
				],
			],
		]);
	},
);

outsideApi.it(
	"an app that keeps answers keeps no failure and sends every change",
	[answers("/foods/oats", 503, {}), keepsAnswers],
	function* ({ changes, looksUp, requests, story }) {
		const failed = yield* looksUp("oats");
		yield* story.apply([recovers("/foods/oats")]);

		yield* outcomes([
			["during the outage", failed, "status 503"],
			["after it", () => looksUp("oats"), OATS],
			["first change", () => changes("/foods/oats", {}), OATS],
			["second change", () => changes("/foods/oats", {}), OATS],
			["requests", requests, ["GET /foods/oats", "GET /foods/oats", "POST /foods/oats", "POST /foods/oats"]],
		]);
	},
);

outsideApi.it("an app that keeps no answers asks the API every time", [], function* ({ looksUp, requests }) {
	yield* looksUp("oats");
	yield* looksUp("oats");

	yield* outcomes([["requests", requests, ["GET /foods/oats", "GET /foods/oats"]]]);
});
