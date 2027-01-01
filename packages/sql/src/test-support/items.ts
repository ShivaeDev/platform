import { Effect, Schema } from "effect";
import { Model } from "effect/schema";
import { mapSqlError } from "#mapSqlError.ts";
import { Generated } from "#test/Generated.ts";
import { makeRepository } from "#test/makeRepository.ts";
import { sqlStory } from "#test/sqlStory.ts";

class Item extends Model.Class<Item>("Item")({
	id: Generated,
	name: Schema.String,
	parentId: Schema.optional(Schema.NullOr(Schema.Number)),
	quantity: Schema.Number,
	shelf: Schema.optional(Schema.NullOr(Schema.Number)),
}) {}

// PostgreSQL cuts a name off after 63 bytes.
const LENGTH = `items_name_${"ä".repeat(30)}_length_check`;

export const asItemError = mapSqlError({
	constraints: {
		"items_name_key": () => "name taken",
		"items_parent_fkey": () => "parent missing",
		"items_quantity_check": () => "invalid quantity",
		"items_shelf_excl": () => "shelf taken",
		[LENGTH]: () => "name too long",
	},
	fallback: () => "storage unavailable",
});

export const items = sqlStory({
	name: "items with constraints",
	repositories: Effect.all({ items: makeRepository(Item, { table: "items" }) }),
	tables: `create table items (id integer generated always as identity primary key, name text not null,
		"parentId" integer constraint items_parent_fkey references items (id),
		quantity integer not null constraint items_quantity_check check (quantity >= 0), shelf integer,
		constraint items_shelf_excl exclude using gist (int4range(shelf, shelf + 2) with &&) where (shelf is not null),
		constraint items_name_key unique (name), constraint "${LENGTH}" check (length(name) <= 40))`,
	verbs: {},
});

export const originalStored = items.trait("rows", "one item is stored, Original", ({ repositories }) =>
	Effect.asVoid(repositories.items.insert({ name: "Original", quantity: 1 })),
);
