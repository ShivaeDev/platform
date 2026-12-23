import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { keysetPages, tiedRows } from "#test/keysetPages.ts";

keysetPages.it("paging up or down shows each of alice's rows once and then ends", [tiedRows()], function* ({ firstPage, idsPerPage }) {
	yield* outcomes([
		[
			"up",
			() => idsPerPage({ direction: "asc", sort: "rank" }),
			[
				[1, 2],
				[3, 4],
			],
		],
		[
			"down",
			() => idsPerPage({ direction: "desc", sort: "rank" }),
			[
				[4, 3],
				[2, 1],
			],
		],
		[
			"ranks up, ties down",
			() => idsPerPage({ direction: "asc", sort: "rank", tieDirection: "desc" }),
			[
				[3, 2],
				[1, 4],
			],
		],
		["a page of no rows", () => firstPage(0), "failed with a schema error: Expected a value greater than 0"],
	]);
});

keysetPages.it("rows of the same millisecond are not lost between two pages", [tiedRows()], function* ({ idsPerPage }) {
	yield* outcomes([
		[
			"up",
			() => idsPerPage({ direction: "asc", sort: "time" }),
			[
				[2, 1],
				[3, 4],
			],
		],
		[
			"down",
			() => idsPerPage({ direction: "desc", sort: "time" }),
			[
				[4, 3],
				[1, 2],
			],
		],
	]);
});
