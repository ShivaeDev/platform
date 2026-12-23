import { serviceModel } from "#rules/effect/serviceModel.ts";
import { effectResolves } from "#test/effectPolicyFiles.ts";
import { repositoryShows, ruleStory } from "#test/ruleStory.ts";
import { serviceResolves } from "#test/serviceModelFiles.ts";
import { assertThat } from "#testing/assertThat.ts";

const SHOP = {
	"src/inventory/count.ts": `import { Effect } from "effect";

export const countInventory = Effect.fn("Inventory.countInventory")(() => Effect.void);
`,
	"src/inventory/read.ts": `import { Effect } from "effect";

export const read = Effect.fn("Inventory.read")(() => Effect.void);
`,
	"src/inventory/reserve.ts": `import { Effect } from "effect";

export const reserve = () => Effect.fn("Inventory.reserve")(() => Effect.void.pipe(Effect.asVoid));
`,
	"src/inventory/restock.ts": `import { Effect } from "effect";

export const restock = (state: unknown) =>
	state ? Effect.fn("Inventory.restock")(() => Effect.void) : Effect.fn("Inventory.restock")(() => Effect.void);
`,
	"src/inventory/service.ts": `import { Effect } from "effect";
import { defineService } from "@shivaedev/service/defineService.ts";
import { countInventory } from "./count.ts";
import { read } from "./read.ts";
import { reserve } from "./reserve.ts";
import { restock } from "./restock.ts";

export const Inventory = defineService({
	id: "shop/Inventory",
	initialize: Effect.void,
	methods: (state) => ({
		countInventory,
		read: read,
		reserve: reserve(state),
		restock: restock(state),
	}),
	requires: [],
});
`,
	"src/orders/cancel.ts": `import { Effect } from "effect";

export const cancel = () => Effect.void;
`,
	"src/orders/open.ts": `import { Effect } from "effect";

export const open = Effect.fn("Orders.open")(() => Effect.void);
export const reopen = Effect.fn("Orders.reopen")(() => Effect.void);
`,
	"src/orders/pay.ts": `import { Effect } from "effect";

export const pay = () => Effect.void.pipe(Effect.asVoid);
`,
	"src/orders/refund.ts": `import { Effect } from "effect";

export const refund = () => () => Effect.void;
`,
	"src/orders/returned.ts": `import { Effect } from "effect";

export const returned = Effect.fn("Inventory.returned")(() => Effect.void);
`,
	"src/orders/send.ts": `import { Effect } from "effect";

export const send = Effect.fn("Orders.ship")(() => Effect.void);
`,
	"src/orders/service.ts": `import { Effect } from "effect";
import { defineService } from "@shivaedev/service/defineService.ts";
import { track } from "../track.ts";
import { cancel } from "./cancel.ts";
import { open, reopen } from "./open.ts";
import { pay } from "./pay.ts";
import { refund } from "./refund.ts";
import { returned } from "./returned.ts";
import { send } from "./send.ts";
import { split } from "./split.ts";

export const Orders = defineService({
	id: "shop/Orders",
	initialize: Effect.void,
	methods: (state) => ({
		cancel, // reported: Export this operation as Effect.fn("Orders.cancel"). Yield dependencies and the caller from the environment
		open, // reported: Keep one operation export per file beside service.ts. open.ts holds more than one operation.
		pay, // reported: Export this operation as Effect.fn("Orders.pay")
		refund: refund(state), // reported: Export this operation as Effect.fn("Orders.refund")
		reopen, // reported: Keep one operation export per file beside service.ts. open.ts holds more than one operation.
		returned, // reported: Export this operation as Effect.fn("Orders.returned")
		send, // reported: Export this operation as Effect.fn("Orders.send")
		split: split(state), // reported: Export this operation as Effect.fn("Orders.split")
		track, // reported: Keep the track operation export in a sibling file beside this service's service.ts, one operation per file.
	}),
	requires: [],
});
`,
	"src/orders/split.ts": `import { Effect } from "effect";

export const split = (state: unknown) => (state ? Effect.fn("Orders.split")(() => Effect.void) : () => Effect.void);
`,
	"src/track.ts": `import { Effect } from "effect";

export const track = Effect.fn("Orders.track")(() => Effect.void);
`,
};

ruleStory.it(
	"effect/service-model asks for each operation as an Effect.fn with its own span in its own file beside service.ts, and follows factories, branches and pipes to it",
	[effectResolves(), serviceResolves(), repositoryShows(SHOP)],
	function* ({ check, marked }) {
		yield* check(serviceModel);

		yield* assertThat(yield* marked(), (actual) => actual.toEqual(SHOP));
	},
);
