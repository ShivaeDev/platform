import { moduleWith } from "#test/moduleWith.ts";

const PREAMBLE = `import { type Brand, Effect, type Schema } from "effect";
import { thisWeek, today } from "@acme/days/clock.ts";
import type { Id } from "#modules/catalog/ids.ts";
import type { Blob, ItemCode, ItemPrice, StoredComputed } from "#modules/catalog/model.ts";

type PriceOfItem = { cents: number } & Brand.Brand<"ItemPrice">;

type NodeId = "root" | "trash" | \`node-\${string}\`;

interface Linked {
	readonly parent: NodeId | null;
	readonly child?: NodeId;
}

interface Unmarked {}

interface Empty {
	readonly object: {};
	readonly unmarked: Unmarked;
	readonly partial: Partial<Unmarked>;
	readonly keyless: { [K in never]: number };
}

interface Answered {
	readonly answer: string | boolean;
	readonly score: number | true;
	readonly note?: Schema.Json;
}
`;

// What each operation of the catalog returns, as its type and a value.
const RETURNED = {
	answer: "<Answered>({ answer: true, score: true })",
	attachment: "(null as unknown as Blob)",
	blank: "<Record<never, number>>({})",
	code: '("item-a" as ItemCode)',
	document: "<Schema.Json>(null)",
	empties: "<Empty>({ keyless: {}, object: {}, partial: {}, unmarked: {} })",
	handPrice: "({ cents: 1 } as PriceOfItem)",
	history: "<Schema.JsonArray>([])",
	invitation: '(Math.random() > 2 ? { state: "over" as const, why: "expired" } : { name: "Tea", state: "open" as const })',
	item: "(1 as Id)",
	links: "<Linked>({ parent: null })",
	lookup: '<ItemCode | "none">("none")',
	node: '<NodeId>("root")',
	price: "({ cents: 1 } as ItemPrice)",
	prices: "<Record<ItemCode, number>>({})",
	reached: "(today)",
	reserved: "<{ readonly taken: readonly (typeof thisWeek)[]; readonly mine: typeof thisWeek | null }>({ mine: null, taken: [thisWeek] })",
	settings: "<Schema.JsonObject>({})",
	slug: `<\`slug-\${string}\`>("slug-a")`,
	stored: "({ parts: [1, 2], total: 3 } as unknown as StoredComputed)",
};

// An application's catalog. Its ids are branded, one imported through a renaming re-export; its slug is a template and its node ids
// are names or a template that the operations write as their own alias; its stored totals, blobs and prices are brands. The day it returns is a brand of an installed package, whose schema it never imports.
export const catalogProject: Readonly<Record<string, string>> = {
	...moduleWith("catalog", {
		operations: Object.fromEntries(Object.entries(RETURNED).map(([operation, value]) => [operation, `return yield* Effect.succeed${value};`])),
		preamble: PREAMBLE,
		wire: "generated",
	}),
	"node_modules/@acme/days/clock.d.ts": `import type { Day, Days } from "./day.js";

export declare const today: Day;
export declare const thisWeek: Days;
`,
	"node_modules/@acme/days/clock.js": `import { Day, Days } from "./day.js";

export const today = Day.make("2026-11-10");
export const thisWeek = Days.make({ from: today, to: today });
`,
	"node_modules/@acme/days/day.d.ts": `import { Schema } from "effect";

export declare const Day: Schema.brand<Schema.String, "Day">;
export type Day = typeof Day.Type;
export declare const Days: Schema.brand<Schema.Struct<{ readonly from: typeof Day; readonly to: typeof Day }>, "Days">;
export type Days = typeof Days.Type;
`,
	"node_modules/@acme/days/day.js": `import { Schema } from "effect";

export const Day = Schema.String.pipe(Schema.brand("Day"));
export const Days = Schema.Struct({ from: Day, to: Day })
	.check(Schema.makeFilter(({ from, to }) => from <= to))
	.pipe(Schema.brand("Days"));
`,
	"node_modules/@acme/days/package.json": `{ "exports": { "./*.ts": { "types": "./*.d.ts", "default": "./*.js" } }, "name": "@acme/days", "type": "module" }
`,
	"src/modules/catalog/ids.ts": `export { ItemId as Id } from "#modules/catalog/model.ts";
`,
	"src/modules/catalog/model.ts": `import { Predicate, Schema } from "effect";

export interface Computed {
	readonly total: number;
	readonly parts: readonly number[];
}

function isComputed(value: unknown): value is Computed {
	return (
		Predicate.hasProperty(value, "total")
		&& Predicate.isNumber(value.total)
		&& Predicate.hasProperty(value, "parts")
		&& Array.isArray(value.parts)
		&& value.parts.every(Predicate.isNumber)
	);
}

export const StoredComputed = Schema.Unknown.pipe(Schema.refine(isComputed), Schema.brand("StoredComputed"));
export type StoredComputed = typeof StoredComputed.Type;

export const Blob = Schema.Unknown.pipe(Schema.brand("Blob"));
export type Blob = typeof Blob.Type;

export const ItemPrice = Schema.Struct({ cents: Schema.Number }).pipe(Schema.brand("ItemPrice"));
export type ItemPrice = typeof ItemPrice.Type;

export const ItemId = Schema.Number.pipe(Schema.brand("ItemId"));
export type ItemId = typeof ItemId.Type;

export const ItemCode = Schema.TemplateLiteral(["item-", Schema.String]).pipe(Schema.brand("ItemCode"));
export type ItemCode = typeof ItemCode.Type;

export const ItemLookup = Schema.Union([ItemCode, Schema.Literal("none")]);

export const ItemSlug = Schema.TemplateLiteral(["slug-", Schema.String]);

export const NodeId = Schema.Union([Schema.Literal("root"), Schema.Literal("trash"), Schema.TemplateLiteral(["node-", Schema.String])]);
`,
};
