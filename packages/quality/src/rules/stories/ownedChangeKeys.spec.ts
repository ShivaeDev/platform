import { importedChangeKeys } from "#rules/stories/importedChangeKeys.ts";
import { repositoryShows, ruleStory } from "#test/ruleStory.ts";
import { assertThat } from "#testing/assertThat.ts";

const SHOP = {
	"src/client/refresh.ts": `import { readKeys, recordKey } from "@shivaedev/changes/keys.ts";
import { orders } from "#orders.ts";

export const watched = readKeys([{ _tag: "Item", collection: "orders", id: "1" }]); // reported
export const mine = (key: string) => recordKey(orders.name, "alice").startsWith("orders");
export const refresh = (id: string) => utils.orders.byId.invalidate({ ids: [id] });
export const seen = (id: string) => counted("orders", id);
export const own = readKeys([orders.list, orders.item("alice"), { _tag: "Item", collection: orders.name, id: "alice" }]);
`,
	"src/orders.ts": `import { collection } from "@shivaedev/changes/keys.ts";
import { Schema } from "effect";

export const orders = collection("orders", Schema.String, { owner: Schema.String });
`,
	"src/server/connected.ts": `export const connected = (reactivity: Reactivity.Service) => reactivity.invalidateUnsafe(["orders"]); // reported
`,
	"src/server/orders.ts": `import { collectionInvalidationKeys, invalidationKeys, recordKey } from "@shivaedev/changes/keys.ts";
import { invalidateOnCommit } from "@shivaedev/sql/transact.ts";
import { Effect } from "effect";
import * as Reactivity from "effect/reactivity/Reactivity";
import { orders } from "#orders.ts";

export const place = Effect.fn("Orders.place")(function* (order: Order, several: boolean) {
	const reactivity = yield* Reactivity.Reactivity;
	yield* invalidateOnCommit(["orders"]); // reported: Import its owner's declaration
	yield* reactivity.invalidate({ orders: [order.id] }); // reported
	yield* invalidateOnCommit([
		...invalidationKeys([{ _tag: "Bucket", collection: orders.name, field: "owner", value: order.owner }]), // reported
		...(several ? orders.list : ["order"]), // reported
	]);
	yield* invalidateOnCommit(several ? ["orders"] : [orders.item(order.id)]); // reported
	yield* Reactivity.invalidate(["orders"]); // reported
	yield* reactivity.invalidate(["orders"]); // reported
	yield* reactivity.invalidate(collectionInvalidationKeys("orders")); // reported
	yield* reactivity.invalidate([recordKey("orders", order.id)]); // reported

	yield* invalidateOnCommit([orders.list, orders.item("alice"), orders.bucket.owner("alice")]);
	yield* reactivity.invalidate({ [orders.name]: ["alice"] });
	yield* reactivity.invalidate({ ...order.changes });
	yield* invalidateOnCommit(invalidationKeys([orders.item(order.id)]), { publication: "local" });
	yield* reactivity.invalidate([recordKey(orders.name, "alice"), { topic: "orders" }]);
});
`,
};

ruleStory.it(
	"a change names its collection and bucket through the owner's declaration, so a renamed one leaves no stale announcement",
	[repositoryShows(SHOP)],
	function* ({ check, marked }) {
		yield* check(importedChangeKeys);

		yield* assertThat(yield* marked(), (actual) => actual.toEqual(SHOP));
	},
);
