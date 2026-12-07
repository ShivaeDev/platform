// An application's catalog module. Its ids are branded, one imported through a renaming re-export; its lookup finds an item code or
// none, its slug is a template and its node ids are a few names or a template that operations write as their own alias; its stored
// totals, blobs and prices are brands over a guarded unknown, a bare unknown and a struct, a price also written as the operations'
// own alias; and its items carry authored JSON. Each
// operation returns a form the wire carries through a schema the module exports or one of Effect's.
export const CATALOG_PROJECT: Readonly<Record<string, string>> = {
	"src/modules/catalog/catalog.ts": `import { defineModule } from "@shivaedev/contract/defineModule.ts";
import { catalogWire } from "#generated/modules/catalog/catalog.ts";
import {
	Answer,
	Attachment,
	Blank,
	Code,
	Document,
	Empties,
	History,
	Item,
	Links,
	Lookup,
	Node,
	HandPrice,
	Price,
	Prices,
	Settings,
	Slug,
	Stored,
} from "#modules/catalog/operations.ts";

export const Catalog = defineModule({
	name: "catalog",
	operations: [Item, Code, Lookup, Slug, Node, Links, Stored, Attachment, Price, HandPrice, Prices, Document, Settings, History, Answer, Blank, Empties],
	wire: catalogWire,
});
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
	"src/modules/catalog/operations.ts": `import { type Brand, Effect, type Schema } from "effect";
import { query } from "@shivaedev/contract/operation.ts";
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

export const Item = query("item", {
	*run() {
		const id = yield* Effect.succeed(1 as Id);
		return id;
	},
});

export const Code = query("code", {
	*run() {
		const code = yield* Effect.succeed("item-a" as ItemCode);
		return code;
	},
});

export const Lookup = query("lookup", {
	*run() {
		const found = yield* Effect.succeed<ItemCode | "none">("none");
		return found;
	},
});

export const Slug = query("slug", {
	*run() {
		const slug = yield* Effect.succeed<\`slug-\${string}\`>("slug-a");
		return slug;
	},
});

export const Stored = query("stored", {
	*run() {
		const stored = yield* Effect.succeed({ parts: [1, 2], total: 3 } as unknown as StoredComputed);
		return stored;
	},
});

export const Attachment = query("attachment", {
	*run() {
		const blob = yield* Effect.succeed(null as unknown as Blob);
		return blob;
	},
});

export const Price = query("price", {
	*run() {
		const price = yield* Effect.succeed({ cents: 1 } as ItemPrice);
		return price;
	},
});

export const Node = query("node", {
	*run() {
		const node = yield* Effect.succeed<NodeId>("root");
		return node;
	},
});

export const Links = query("links", {
	*run() {
		const links = yield* Effect.succeed<Linked>({ parent: null });
		return links;
	},
});

export const HandPrice = query("handPrice", {
	*run() {
		const price = yield* Effect.succeed({ cents: 1 } as PriceOfItem);
		return price;
	},
});

export const Prices = query("prices", {
	*run() {
		const prices: Record<ItemCode, number> = yield* Effect.succeed({});
		return prices;
	},
});

export const Document = query("document", {
	*run() {
		const document = yield* Effect.succeed<Schema.Json>(null);
		return document;
	},
});

export const Settings = query("settings", {
	*run() {
		const settings = yield* Effect.succeed<Schema.JsonObject>({});
		return settings;
	},
});

export const History = query("history", {
	*run() {
		const history = yield* Effect.succeed<Schema.JsonArray>([]);
		return history;
	},
});

export const Blank = query("blank", {
	*run() {
		const blank: Record<never, number> = yield* Effect.succeed({});
		return blank;
	},
});

export const Empties = query("empties", {
	*run() {
		const empties = yield* Effect.succeed<Empty>({ keyless: {}, object: {}, partial: {}, unmarked: {} });
		return empties;
	},
});

export const Answer = query("answer", {
	*run() {
		const answered = yield* Effect.succeed<Answered>({ answer: true, score: true });
		return answered;
	},
});
`,
};
