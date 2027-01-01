import { moduleWith } from "#test/moduleWith.ts";

// What the refused operations import, and the types their author keeps in their own file.
const PREAMBLE = `import { Config, Effect, Option, Schema } from "effect";
import { stock } from "@acme/stock";
import { type Shelf, type Sku, Worn as WornDraft } from "#modules/refused/brands.ts";
import { RefusedDraft } from "./brands.ts";
import {
	type BinId, Busy, Counter, type CrateId, type HandComputed, Level, type Letter, type NoteId, soldOut, type TipInDollars, type Tree,
	type TwiceComputed, type UserId, Worn,
} from "#modules/refused/model.ts";

class Hidden extends Schema.TaggedError<Hidden>()("Hidden", { message: Schema.String }) {}

export class Doomed extends Schema.TaggedError<Doomed>()("Doomed", { message: Schema.String }) {}

class Secret extends Schema.Class<Secret>("Secret")({ code: Schema.String }) {}

const Draft = Schema.Struct({ title: Schema.String });

type DrawerId = "drawer" | \`drawer-\${string}\`;
`;

// Beside the refused operations stand a package that hides its error's class and two files of the module, which name a class and a brand twice.
export function refusedModule(operations: Readonly<Record<string, string>>): Readonly<Record<string, string>> {
	return {
		...moduleWith("refused", { operations, preamble: PREAMBLE, wire: "none" }),
		"node_modules/@acme/stock/index.ts": `import { Effect } from "effect";
import { SoldOut } from "./internal.ts";

export const stock: Effect.Effect<number, SoldOut> = Effect.fail(new SoldOut({ message: "sold out" }));
`,
		"node_modules/@acme/stock/internal.ts": `import { Schema } from "effect";

export class SoldOut extends Schema.TaggedError<SoldOut>()("SoldOut", { message: Schema.String }) {}
`,
		"node_modules/@acme/stock/package.json": `{ "exports": { ".": "./index.ts" }, "name": "@acme/stock", "type": "module" }
`,
		"src/modules/refused/brands.ts": `import { Schema } from "effect";

export const RefusedDraft = Schema.Struct({ body: Schema.String });

export const Shelf = Schema.String.pipe(Schema.brand("Shelf"));
export type Shelf = typeof Shelf.Type;

export const Sku = Schema.String.pipe(Schema.brand("Sku"));
export type Sku = typeof Sku.Type;

export class Worn extends Schema.TaggedError<Worn>()("Worn", { page: Schema.Number }) {}
`,
		"src/modules/refused/model.ts": `import { Brand, Data, Predicate, Schema } from "effect";

export enum Level {
	Low,
	High,
}

export interface Tree {
	readonly children: readonly Tree[];
}

export class Worn extends Schema.TaggedError<Worn>()("Worn", { size: Schema.Number }) {}

export class Busy extends Data.TaggedError("Busy")<{ readonly message: string }> {}

export class Counter {
	readonly count = 1;
}

export type NoteId = number & Brand.Brand<"NoteId">;

export type UserId = string & { readonly __brand: "UserId" };

export type Letter = ("a" | "b") & Brand.Brand<"Letter">;

export const SkuCode = Schema.String.pipe(Schema.brand("Sku"));

export interface Computed {
	readonly total: number;
}

function isComputed(value: unknown): value is Computed {
	return Predicate.hasProperty(value, "total") && Predicate.isNumber(value.total);
}

export type HandComputed = Computed & Brand.Brand<"Hand">;

export const TwiceComputed = Schema.Unknown.pipe(Schema.refine(isComputed), Schema.brand("TwiceComputed"));
export type TwiceComputed = typeof TwiceComputed.Type;

export const StoredTwice = Schema.Unknown.pipe(Schema.refine(isComputed), Schema.brand("TwiceComputed"));

export const Tip = Schema.Struct({ cents: Schema.Number }).pipe(Schema.brand("Tip"));

export type TipInDollars = { readonly dollars: number } & Brand.Brand<"Tip">;

export const BinId = Schema.Union([Schema.Literal("bin"), Schema.TemplateLiteral(["bin-", Schema.String])]);
export type BinId = typeof BinId.Type;

export const CrateId = Schema.Union([Schema.Literal("crate"), Schema.TemplateLiteral(["crate-", Schema.String])]);
export type CrateId = typeof CrateId.Type;

export const Crate = Schema.Union([Schema.Literal("crate"), Schema.TemplateLiteral(["crate-", Schema.String])]);
`,
		"tsconfig.json": `{
	"compilerOptions": { "customConditions": ["@shivaedev/source"], "types": [] },
	"extends": "@shivaedev/quality/tsconfig/base.json",
	"include": ["src", "lib"]
}
`,
	};
}
