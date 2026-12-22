import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { answersInText, answersWithoutBody, unansweredPromotion } from "#test/http-client/promotionAnswers.ts";
import { outsideReply, readApis } from "#test/http-client/readApis.ts";

for (const [answer, trait] of [
	["HTTP 202 and no body", answersWithoutBody(202)],
	["HTTP 204", answersWithoutBody(204)],
	["plain text", answersInText("Promoted")],
	["JSON that is not the client's schema", outsideReply({ promoted: true })],
	["a body beyond the 64-byte limit", answersInText("x".repeat(100))],
] as const) {
	readApis.it(`a promotion answered with ${answer} is sent`, [trait], function* ({ promotes }) {
		expect(yield* promotes("food")).toBe("sent");
	});
}

readApis.it("the same promotion sent twice reaches the outside API twice", [], function* ({ promotes, promotions }) {
	yield* promotes("food");
	yield* promotes("food");

	expect(yield* promotions()).toStrictEqual(["POST", "POST"]);
});

readApis.it("a promotion answered with HTTP 404 fails with its status", [outsideReply({}, 404)], function* ({ promotes }) {
	expect(yield* promotes("food")).toBe("food: status 404");
});

readApis.it("a promotion the outside API does not answer fails as timeout", [unansweredPromotion], function* ({ promotionTimesOut }) {
	expect(yield* promotionTimesOut("tmdb")).toBe("tmdb: timeout");
});

readApis.it(
	"two HTTP 503 promotions open tmdb's circuit, so the third promotion and a search fail as circuit-open without an outside request",
	[outsideReply({}, 503)],
	function* ({ promotes, promotions, read, searches }) {
		const failed = [yield* promotes("tmdb"), yield* promotes("tmdb")];

		yield* outcomes([
			["first two promotions", failed, ["tmdb: status 503", "tmdb: status 503"]],
			["third promotion", () => promotes("tmdb"), "tmdb: circuit-open"],
			["search", () => read("tmdb"), "tmdb: circuit-open"],
			["outside promotions", promotions, ["POST", "POST"]],
			["outside searches", searches, []],
		]);
	},
);

readApis.it("the request log of a promotion records the POST method, source and path", [], function* ({ promotes, recordedLogs, remoteUrl }) {
	yield* promotes("withings");

	const url = `${yield* remoteUrl()}/promotions`;
	expect(yield* recordedLogs()).toMatchObject([{ annotations: { method: "POST", source: "withings", url }, message: "Outside API request" }]);
});
