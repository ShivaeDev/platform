import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { attempt } from "#test/outcome.ts";
import { pagesOf, ranks, tiedRanks } from "#test/ranks.ts";

ranks.it("paging up or down shows each of alice's rows once and then ends", [tiedRanks], function* () {
	yield* outcomes([
		[
			"up",
			() => pagesOf({ direction: "asc", sort: "rank" }),
			[
				[1, 2],
				[3, 4],
			],
		],
		[
			"down",
			() => pagesOf({ direction: "desc", sort: "rank" }),
			[
				[4, 3],
				[2, 1],
			],
		],
		[
			"ranks up, ties down",
			() => pagesOf({ direction: "asc", sort: "rank", tieDirection: "desc" }),
			[
				[3, 2],
				[1, 4],
			],
		],
		[
			"a page of no rows",
			() => attempt(pagesOf({ direction: "asc", limit: 0, sort: "rank" })),
			"failed with schema error: Expected a value greater than 0",
		],
	]);
});

ranks.it("rows of the same millisecond are not lost between two pages", [tiedRanks], function* () {
	yield* outcomes([
		[
			"up",
			() => pagesOf({ direction: "asc", sort: "time" }),
			[
				[2, 1],
				[3, 4],
			],
		],
		[
			"down",
			() => pagesOf({ direction: "desc", sort: "time" }),
			[
				[4, 3],
				[1, 2],
			],
		],
	]);
});
