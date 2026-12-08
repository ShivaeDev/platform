import { Effect } from "effect";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { remoteAnswers } from "#test/http-client/answers.ts";
import { outsideReply, readApis, withheldRead } from "#test/http-client/readApis.ts";
import { httpClient } from "#test/http-client/story.ts";

for (const status of [408, 500, 502, 503, 504]) {
	readApis.it(
		`two HTTP ${status} answers in a row open tmdb's circuit, so the third search fails as circuit-open without an outside request`,
		[outsideReply({ name: "private body" }, status)],
		function* ({ read, searches }) {
			expect([yield* read("tmdb"), yield* read("tmdb")]).toStrictEqual([`tmdb: status ${status}`, `tmdb: status ${status}`]);

			const third = yield* read("tmdb");

			yield* outcomes([
				["third search", () => Effect.succeed(third), "tmdb: circuit-open"],
				["outside searches", searches, ["private search", "private search"]],
			]);
		},
	);
}

readApis.it(
	"two reads that time out open tmdb's circuit, so the next search fails at once as circuit-open",
	[withheldRead("headers")],
	function* ({ read, readTimesOut }) {
		const timedOut = [yield* readTimesOut("tmdb"), yield* readTimesOut("tmdb")];

		const next = yield* read("tmdb");

		yield* outcomes([
			["timed-out reads", () => Effect.succeed(timedOut), ["tmdb: timeout", "tmdb: timeout"]],
			["next search", () => Effect.succeed(next), "tmdb: circuit-open"],
		]);
	},
);

readApis.it(
	"once the open time passes, a successful search closes tmdb's circuit and later searches reach the outside API",
	[outsideReply({ name: "private body" }, 503)],
	function* ({ circuitOpenTimePasses, read, outsideApiAnswers, searches }) {
		yield* read("tmdb");
		yield* read("tmdb");
		yield* outsideApiAnswers({ name: "paper" });
		expect(yield* read("tmdb", "apple")).toBe("tmdb: circuit-open");

		yield* circuitOpenTimePasses();

		yield* outcomes([
			["probe search", () => read("tmdb", "apple"), { name: "paper" }],
			["next search", () => read("tmdb", "pear"), { name: "paper" }],
			["outside searches", searches, ["private search", "private search", "apple", "pear"]],
		]);
	},
);

for (const status of [400, 429]) {
	readApis.it(
		`HTTP ${status} answers leave tmdb's circuit closed, so every search reaches the outside API`,
		[outsideReply({}, status)],
		function* ({ read, searches }) {
			yield* read("tmdb");
			yield* read("tmdb");

			yield* outcomes([
				["third search", () => read("tmdb"), `tmdb: status ${status}`],
				["outside searches", searches, ["private search", "private search", "private search"]],
			]);
		},
	);
}

readApis.it(
	"HTTP 404 answers read as not found and leave withings' circuit closed, so every search reaches the outside API",
	[outsideReply({}, 404)],
	function* ({ read, searches }) {
		yield* read("withings");
		yield* read("withings");

		yield* outcomes([
			["third search", () => read("withings"), "not found"],
			["outside searches", searches, ["private search", "private search", "private search"]],
		]);
	},
);

readApis.it("a search whose breaker store cannot be reached fails as circuit-store without an outside request", [], function* ({ read, searches }) {
	const result = yield* read("tmdb-unshared");

	yield* outcomes([
		["search", () => Effect.succeed(result), "tmdb-unshared: circuit-store"],
		["outside searches", searches, []],
	]);
});

readApis.it(
	"food is built without a circuit breaker, so its third search after two HTTP 503 answers still reaches the outside API",
	[outsideReply({ name: "private body" }, 503)],
	function* ({ read, searches }) {
		yield* read("food");
		yield* read("food");

		yield* outcomes([
			["third search", () => read("food"), "food: status 503"],
			["outside searches", searches, ["private search", "private search", "private search"]],
		]);
	},
);

for (const [placement, answers, requests] of [
	["native", ["HTTP 503", "HTTP 503", "circuit open"], ["POST /answer", "POST /answer"]],
	["filtered", ["HTTP 503", "HTTP 503", "HTTP 503"], ["POST /answer", "POST /answer", "POST /answer"]],
] as const) {
	httpClient.it(
		`after two HTTP 503 answers, a third POST through a circuit breaker on the ${placement} client answers ${answers[2]}`,
		[remoteAnswers(503)],
		function* ({ answerThroughBreaker, requests: sent }) {
			const first = [yield* answerThroughBreaker(placement), yield* answerThroughBreaker(placement)];

			const third = yield* answerThroughBreaker(placement);

			yield* outcomes([
				["answers", () => Effect.succeed([...first, third]), answers],
				["remote requests", sent, requests],
			]);
		},
	);
}
