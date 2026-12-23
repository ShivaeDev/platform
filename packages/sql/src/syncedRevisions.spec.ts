import { DateTime } from "effect";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { changesWatched, pullsStored, revisions } from "#test/revisions.ts";

revisions.it(
	"a sync replaces only older pull requests and returns the ones it wrote",
	[
		pullsStored([
			[12, 1],
			[12, 2],
			[12, 3],
		]),
		changesWatched(),
	],
	function* ({ announcedChanges, pulls, syncPull, syncPulls }) {
		yield* outcomes([
			["an older revision", () => syncPull(11), "unchanged"],
			["announced after it", () => announcedChanges(), []],
			[
				"a newer, an older, an equal and a new pull request",
				() =>
					syncPulls([
						[13, 1],
						[11, 2],
						[12, 3],
						[14, 4],
					]),
				["updated 1: Revision 13 at 13:00", "inserted 4: Revision 14 at 14:00"],
			],
			[
				"a batch whose last row is invalid",
				() =>
					syncPulls([
						[15, 1],
						[15, -1],
					]),
				"failed with a constraint violation (SQLSTATE 23514)",
			],
			[
				"a batch that brings one pull request twice",
				() =>
					syncPulls([
						[15, 1],
						[16, 1],
					]),
				"failed with an unclassified SQL failure (SQLSTATE 21000)",
			],
			["pull requests", () => pulls(), ["1: Revision 13 at 13:00", "2: Revision 12 at 12:00", "3: Revision 12 at 12:00", "4: Revision 14 at 14:00"]],
		]);
	},
);

revisions.it(
	"a sync that waited for a newer one does not overwrite it",
	[pullsStored([[10, 1]])],
	function* ({ pulls, syncPullWhileNewerRevisionLocked }) {
		yield* outcomes([
			["the sync that waited", () => syncPullWhileNewerRevisionLocked(11, 13), "unchanged"],
			["pull request", () => pulls(), ["1: Revision 13 at 13:00"]],
		]);
	},
);

const elevenAm = DateTime.makeUnsafe("2026-10-25T11:00:00Z");

revisions.it("a sync may compare any field with the incoming row", [pullsStored([[12, 1]])], function* ({ pulls, syncPullWhere }) {
	yield* outcomes([
		["only one of no ids", () => syncPullWhere(14, { id: { in: [] } }), "unchanged"],
		["only with the same title", () => syncPullWhere(14, { title: { excluded: "title" } }), "unchanged"],
		[
			"a bound beside the same time",
			() => syncPullWhere(13, { updatedAt: { excluded: "updatedAt", gte: elevenAm } }),
			"failed with a schema error at updatedAt.excluded",
		],
		["pull request", () => pulls(), ["1: Revision 12 at 12:00"]],
		["one of two ids", () => syncPullWhere(13, { id: { in: [1, 2] } }), "updated 1: Revision 12 at 13:00"],
	]);
});
