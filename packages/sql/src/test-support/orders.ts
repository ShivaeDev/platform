import { Effect, Schema } from "effect";
import { Model } from "effect/schema";
import { collection } from "@shivaedev/changes/keys.ts";
import { makeRepository } from "#test/makeRepository.ts";
import { sqlStory } from "#test/sqlStory.ts";

class Order extends Model.Class<Order>("Order")({ id: Schema.Int, state: Schema.String }) {}

export const orderKeys = collection("orders", Schema.Number);

export const orders = sqlStory({
	name: "orders saved in transactions",
	repositories: Effect.all({ orders: makeRepository(Order, { table: orderKeys }) }),
	tables: `create table orders (id integer primary key, state text not null default 'open');
		create table notes (order_id integer references orders (id) deferrable initially deferred)`,
	verbs: {},
});
