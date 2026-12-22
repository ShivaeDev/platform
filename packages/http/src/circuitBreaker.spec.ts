import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { answers, breakerAfterTwo, loses, outsideApi, recovers, staysSilent } from "#test/outside-api/story.ts";

const OATS = { energy: 379, name: "oats" };

outsideApi.it(
	"after two failures in a row the app stops asking for thirty seconds, then asks again and stays connected",
	[breakerAfterTwo, answers("/foods/oats", 503, {})],
	function* ({ looksUp, requests, story, timePasses }) {
		const failures = [yield* looksUp("oats"), yield* looksUp("oats")];
		yield* story.apply([recovers("/foods/oats")]);

		yield* outcomes([
			["failures", failures, ["status 503", "status 503"]],
			["third lookup", () => looksUp("oats"), "circuit-open"],
			["requests", requests, ["GET /foods/oats", "GET /foods/oats"]],
		]);

		yield* timePasses("30 seconds");
		yield* outcomes([
			["lookup after thirty seconds", () => looksUp("oats"), OATS],
			["next lookup", () => looksUp("oats"), OATS],
		]);
	},
);

const REFUSALS = [400, 404, 429];
const OUTAGES = [408, 500, 502, 503, 504];

outsideApi.it(
	"server errors, timeouts and lost connections open the circuit, while refusals, unknown foods and rate limits do not",
	[
		breakerAfterTwo,
		...[...REFUSALS, ...OUTAGES].map((status) => answers(`/foods/${status}`, status, {})),
		loses("lost", "before it answers"),
		staysSilent("silent", "headers"),
	],
	function* ({ looksUp, looksUpFor }) {
		yield* looksUpFor("5 seconds", "silent", "silent");
		yield* looksUpFor("5 seconds", "silent", "silent");
		for (const food of [...REFUSALS, ...OUTAGES, "lost"].map(String)) {
			yield* looksUp(food, food);
			yield* looksUp(food, food);
		}

		yield* outcomes([
			...REFUSALS.map((status) => [`after HTTP ${status}`, () => looksUp("oats", String(status)), OATS] as const),
			...[...OUTAGES, "lost", "silent"].map((trouble) => [`after ${trouble}`, () => looksUp("oats", String(trouble)), "circuit-open"] as const),
		]);
	},
);
