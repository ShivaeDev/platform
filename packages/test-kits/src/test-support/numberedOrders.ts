import { Layer, Schema } from "effect";
import { Model } from "effect/schema";
import { defineRepository } from "@shivaedev/sql/defineRepository.ts";
import { keepsRows } from "#test/letters.ts";

class Order extends Model.Class<Order>("Order")({
	customerName: Schema.String,
	id: Model.Field({ json: Schema.Int, select: Schema.Int, update: Schema.Int }),
	number: Schema.Int,
}) {}

const Orders = defineRepository(Order, { conflictColumns: ["customerName", "number"], table: "order" });

export const numberedOrders = keepsRows("orders, which each customer numbers from 1", Orders);

export const ordersTwice = keepsRows("orders, in one file by the customer's number for them and in another by id alone", {
	layer: Layer.merge(Orders.layer, defineRepository(Order, { table: "order" }).layer),
});
