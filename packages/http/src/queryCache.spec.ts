import { Effect } from "effect";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { outsideReply, readApis } from "#test/http-client/readApis.ts";

const APPLES = { pageSize: 5, query: "apple" };

readApis.it("a repeated POST search with the same criteria reaches the outside API once", [], function* ({ searchCriteria, searchesByCriteria }) {
	const answers = [yield* searchesByCriteria("usda", APPLES), yield* searchesByCriteria("usda", APPLES)];

	yield* outcomes([
		["answers", () => Effect.succeed(answers), [{ name: "paper" }, { name: "paper" }]],
		["outside searches", searchCriteria, ['* {"pageSize":5,"query":"apple"}']],
	]);
});

readApis.it("POST searches that differ in body or headers each reach the outside API", [], function* ({ searchCriteria, searchesByCriteria }) {
	yield* searchesByCriteria("usda", APPLES);
	yield* searchesByCriteria("usda", { ...APPLES, query: "pear" });
	yield* searchesByCriteria("usda", APPLES, "de");

	expect(yield* searchCriteria()).toStrictEqual([
		'* {"pageSize":5,"query":"apple"}',
		'* {"pageSize":5,"query":"pear"}',
		'de {"pageSize":5,"query":"apple"}',
	]);
});

readApis.it(
	"a cached POST search reaches the outside API again once its time to live passes",
	[],
	function* ({ searchCriteria, searchesByCriteria, timeToLivePasses }) {
		yield* searchesByCriteria("usda", APPLES);
		yield* timeToLivePasses();
		yield* searchesByCriteria("usda", APPLES);

		expect(yield* searchCriteria()).toStrictEqual(['* {"pageSize":5,"query":"apple"}', '* {"pageSize":5,"query":"apple"}']);
	},
);

readApis.it(
	"a failed POST search is not cached",
	[outsideReply({ error: "unavailable" }, 503)],
	function* ({ outsideApiAnswers, searchesByCriteria }) {
		const failed = yield* searchesByCriteria("usda", APPLES);
		yield* outsideApiAnswers({ name: "apple" });

		yield* outcomes([
			["failed search", () => Effect.succeed(failed), "usda: status 503"],
			["next search", () => searchesByCriteria("usda", APPLES), { name: "apple" }],
		]);
	},
);

readApis.it("withings, built without a cache, sends every POST search to the outside API", [], function* ({ searchCriteria, searchesByCriteria }) {
	yield* searchesByCriteria("withings", APPLES);
	yield* searchesByCriteria("withings", APPLES);

	expect(yield* searchCriteria()).toStrictEqual(['* {"pageSize":5,"query":"apple"}', '* {"pageSize":5,"query":"apple"}']);
});

readApis.it(
	"an HTTP 404 barcode answers as an unknown product and is cached like any answer",
	[outsideReply({ error: "not found" }, 404)],
	function* ({ readsBarcode, searches }) {
		const answers = [yield* readsBarcode("4006381333931"), yield* readsBarcode("4006381333931")];

		yield* outcomes([
			["answers", () => Effect.succeed(answers), ["unknown product", "unknown product"]],
			["outside lookups", searches, ["4006381333931"]],
		]);
	},
);

readApis.it(
	"unknown barcodes count as answers, so three in a row leave the barcode circuit closed",
	[outsideReply({ error: "not found" }, 404)],
	function* ({ outsideApiAnswers, readsBarcode }) {
		const unknown = [yield* readsBarcode("1"), yield* readsBarcode("2"), yield* readsBarcode("3")];
		yield* outsideApiAnswers({ name: "oats" });

		yield* outcomes([
			["unknown barcodes", () => Effect.succeed(unknown), ["unknown product", "unknown product", "unknown product"]],
			["known barcode", () => readsBarcode("4"), "oats"],
		]);
	},
);

readApis.it(
	"an HTTP 404 search reads as not found, while a write answered with HTTP 404 fails with its status",
	[outsideReply({ error: "not found" }, 404)],
	function* ({ read, refreshesToken }) {
		yield* outcomes([
			["search", () => read(), "not found"],
			["write", () => refreshesToken(), "withings: status 404"],
		]);
	},
);
