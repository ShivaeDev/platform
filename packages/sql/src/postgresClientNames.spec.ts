import { Option, Stream } from "effect";
import { identity } from "effect/Function";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { clientOptions } from "#clientOptions.ts";
import { namedColumns, snakeCase } from "#test/namedColumns.ts";

const noon = new Date("2026-10-01T12:00:00.000Z");
const later = new Date("2026-10-01T13:00:00.000Z");
const WHEN_NEWER = { updateColumns: ["createdAt"], updateWhere: { createdAt: { lt: { excluded: "createdAt" } } } } as const;

snakeCase.it(
	"a camelCase field lives in a snake_case column for every kind of statement",
	[],
	function* ({ rows: { findMany, insert, upsert }, sql }) {
		yield* outcomes([
			["an insert", () => insert({ createdAt: noon, id: 1 }), { createdAt: noon, id: 1 }],
			["stored", () => sql`select created_at from rows`.withoutTransform, [{ "created_at": noon }]],
			[
				"a filtered and ordered read",
				() => findMany({ orderBy: { direction: "asc", field: "createdAt" }, where: { createdAt: noon } }),
				[{ createdAt: noon }],
			],
			["raw SQL", () => sql`select created_at from rows where ${sql("createdAt")} = ${noon}`, [{ createdAt: noon }]],
			["a raw stream", () => Stream.runCollect(sql`select created_at from rows`.stream), [{ createdAt: noon }]],
			["a sync with the same time", () => upsert({ createdAt: noon, id: 1 }, WHEN_NEWER), Option.none()],
			[
				"a sync with a later time",
				() => upsert({ createdAt: later, id: 1 }, WHEN_NEWER),
				Option.some({ inserted: false, row: { createdAt: later } }),
			],
			["stored after it", () => sql`select created_at from rows`.withoutTransform, [{ "created_at": later }]],
		]);
	},
);

namedColumns("chosen column names", "createdAt", clientOptions({ transformQueryNames: identity, transformResultNames: identity })).it(
	"an application's own name rules win over snake_case",
	[],
	function* ({ rows: { insertVoid }, sql }) {
		yield* insertVoid({ createdAt: noon, id: 1 });

		yield* outcomes([["the column keeps its name", () => sql`select "createdAt", id as row_id from rows`, [{ createdAt: noon, "row_id": 1 }]]]);
	},
);

snakeCase.it(
	"names inside stored JSON are never changed, also by Effect's own client with our options",
	[],
	function* ({ baskets, nativeClient, sql }) {
		const cooked = { "item:cooked_fish": 1, "raw_fish": 2 };
		yield* baskets.insertVoid({ id: 1, itemCounts: cooked });
		yield* sql`insert into baskets (id, item_counts) values (2, ${sql.json(cooked)})`;

		const native = yield* nativeClient();
		yield* native`insert into baskets (id, item_counts) values (3, ${native.json(cooked)})`;

		const stored = [1, 2, 3].map((id) => ({ id, itemCounts: cooked }));
		yield* outcomes([
			["read back", () => baskets.findMany({}), stored],
			["read by raw SQL", () => sql`select id, item_counts from baskets`, stored],
			["read by the native client", () => native`select id, item_counts from baskets`, stored],
		]);
	},
);
