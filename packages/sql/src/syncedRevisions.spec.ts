import { Option } from "effect";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { BY_ID } from "#test/Generated.ts";
import { attempt } from "#test/outcome.ts";
import { pulls, revision, storedAt } from "#test/pulls.ts";

const WHEN_NEWER = { updateColumns: ["title", "updatedAt"], updateWhere: { updatedAt: { lt: { excluded: "updatedAt" } } } } as const;

pulls.it(
	"a sync replaces only older pull requests and returns the ones it wrote",
	[storedAt(12, 1, 2, 3)],
	function* ({ announced, pulls: { findMany, upsert, upsertMany } }) {
		yield* announced();

		yield* outcomes([
			["an older revision", () => upsert(revision(11), WHEN_NEWER), Option.none()],
			["announced after it", () => announced(), []],
			[
				"a newer, an older, an equal and a new pull request",
				() => upsertMany([revision(13, 1), revision(11, 2), revision(12, 3), revision(14, 4)], WHEN_NEWER),
				[
					{ inserted: false, row: revision(13, 1) },
					{ inserted: true, row: revision(14, 4) },
				],
			],
			[
				"a batch whose last row is invalid",
				() => attempt(upsertMany([revision(15, 1), revision(15, -1)], WHEN_NEWER)),
				"failed with constraint error (SQLSTATE 23514)",
			],
			[
				"a batch that brings one pull request twice",
				() => attempt(upsertMany([revision(15, 1), revision(16, 1)], WHEN_NEWER)),
				"failed with unknown error (SQLSTATE 21000)",
			],
			["pull requests", () => findMany({ orderBy: BY_ID }), [revision(13, 1), revision(12, 2), revision(12, 3), revision(14, 4)]],
		]);
	},
);

pulls.it(
	"a sync that waited for a newer one does not overwrite it",
	[storedAt(10, 1)],
	function* ({ pulls: { findMany, upsert }, whileUncommitted }) {
		yield* outcomes([
			["the sync that waited", () => whileUncommitted(upsert(revision(13), WHEN_NEWER), upsert(revision(11), WHEN_NEWER)), Option.none()],
			["pull request", () => findMany({}), [revision(13)]],
		]);
	},
);

pulls.it("a sync may compare any field with the incoming row", [storedAt(12, 1)], function* ({ pulls: { findMany, upsert } }) {
	const updateColumns = ["updatedAt"] as const;

	yield* outcomes([
		["only one of no ids", () => upsert(revision(14), { updateColumns, updateWhere: { id: { in: [] } } }), Option.none()],
		["only with the same title", () => upsert(revision(14), { updateColumns, updateWhere: { title: { excluded: "title" } } }), Option.none()],
		[
			"a bound beside the same time",
			() => attempt(upsert(revision(13), { updateColumns, updateWhere: { updatedAt: { excluded: "updatedAt", gte: revision(11).updatedAt } } })),
			"failed with schema error at updatedAt.excluded",
		],
		["pull request", () => findMany({}), [revision(12)]],
		[
			"one of two ids",
			() => upsert(revision(13), { updateColumns, updateWhere: { id: { in: [1, 2] } } }),
			Option.some({ inserted: false, row: { title: "Revision 12", updatedAt: revision(13).updatedAt } }),
		],
	]);
});
