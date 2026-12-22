// Operations of the refused module that return a brand, or a record keyed by one, in a form the wire cannot carry exactly.
export const REFUSED_BRANDS: Readonly<Record<string, string>> = {
	"src/modules/refused/branded.ts": `import { Brand, Predicate, Schema } from "effect";

export type NoteId = number & Brand.Brand<"NoteId">;

export const noteId = Brand.nominal<NoteId>();

export const Shelf = Schema.String.pipe(Schema.brand("Shelf"));
export type Shelf = typeof Shelf.Type;

export type UserId = string & { readonly __brand: "UserId" };

export type Letter = ("a" | "b") & Brand.Brand<"Letter">;

export interface Computed {
	readonly total: number;
}

function isComputed(value: unknown): value is Computed {
	return Predicate.hasProperty(value, "total") && Predicate.isNumber(value.total);
}

export type HandComputed = Computed & Brand.Brand<"Hand">;

export const handComputed = Brand.nominal<HandComputed>();

export const TwiceComputed = Schema.Unknown.pipe(Schema.refine(isComputed), Schema.brand("TwiceComputed"));
export type TwiceComputed = typeof TwiceComputed.Type;

export const StoredTwice = Schema.Unknown.pipe(Schema.refine(isComputed), Schema.brand("TwiceComputed"));

export const Tip = Schema.Struct({ cents: Schema.Number }).pipe(Schema.brand("Tip"));

export type TipInDollars = { readonly dollars: number } & Brand.Brand<"Tip">;
`,
	"src/modules/refused/brands.ts": `import { Effect } from "effect";
import { query } from "@shivaedev/contract/operation.ts";
import {
	handComputed,
	type Letter,
	type NoteId,
	noteId,
	type Shelf,
	type TipInDollars,
	type TwiceComputed,
	type UserId,
} from "#modules/refused/branded.ts";
import { type Sku, shared } from "#modules/refused/shared.ts";

export const ReturnsBrand = query("returnsBrand", {
	reads: () => [shared.list],
	*run() {
		return noteId(yield* Effect.succeed(1));
	},
});

export const ReturnsTwiceBranded = query("returnsTwiceBranded", {
	reads: () => [shared.list],
	*run() {
		return yield* Effect.succeed("a" as Sku);
	},
});

export const ReturnsUnexportedObjectBrand = query("returnsUnexportedObjectBrand", {
	reads: () => [shared.list],
	*run() {
		return handComputed(yield* Effect.succeed({ total: 1 }));
	},
});

export const ReturnsTwiceExportedObjectBrand = query("returnsTwiceExportedObjectBrand", {
	reads: () => [shared.list],
	*run() {
		return yield* Effect.succeed({ total: 1 } as TwiceComputed);
	},
});

export const ReturnsAliasWithOtherFields = query("returnsAliasWithOtherFields", {
	reads: () => [shared.list],
	*run() {
		return yield* Effect.succeed({ dollars: 1 } as TipInDollars);
	},
});

export const ReturnsHandBranded = query("returnsHandBranded", {
	reads: () => [shared.list],
	*run() {
		return yield* Effect.succeed("a" as UserId);
	},
});

export const ReturnsNumberBrandKeys = query("returnsNumberBrandKeys", {
	reads: () => [shared.list],
	*run() {
		const titles: Record<NoteId, string> = yield* Effect.succeed({});
		return titles;
	},
});

export const ReturnsLiteralBrandKeys = query("returnsLiteralBrandKeys", {
	reads: () => [shared.list],
	*run() {
		return yield* Effect.succeed<Record<Letter, number>>({} as Record<Letter, number>);
	},
});

export const ReturnsReadonlyLiteralBrandKeys = query("returnsReadonlyLiteralBrandKeys", {
	reads: () => [shared.list],
	*run() {
		return yield* Effect.succeed<Readonly<Record<Letter | "c", number>>>({ c: 1 });
	},
});

export const ReturnsPartialRecord = query("returnsPartialRecord", {
	reads: () => [shared.list],
	*run() {
		const counts: Partial<Record<Shelf, number>> = yield* Effect.succeed({});
		return counts;
	},
});
`,
};
