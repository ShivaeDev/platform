import { specHelpers } from "#rules/stories/specHelpers.ts";
import { repositoryShows, ruleStory } from "#test/ruleStory.ts";
import { assertThat } from "#testing/assertThat.ts";

const SHOP = {
	"src/invoice.test.ts": `import { it } from "vitest";

it("is no story", () => {
	document.title = "Invoice";
});
`,
	"src/orders.ts": `import { mkdirSync } from "node:fs";

export const start = () => mkdirSync("orders");
`,
	"src/shipping.spec.ts": `import { Effect } from "effect";
import { mkdtempSync, readFileSync, symlinkSync, writeFileSync } from "node:fs";
import fs from "node:fs";
import { appendFile } from "node:fs/promises";
import { expect } from "vitest";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { copyFile } from "#disk.ts";

const orders = storyKit({});
const ADA = { name: "Ada" };

const start = () => app.start(); // reported: Move the action into the story kit's verbs
function place(name: string) { // reported
	placed.push({ name });
}
const stop = function () { // reported
	app.stop();
};
const ship = Effect.fn("ship")(function* (order: Order) { // reported
	yield* order.ship();
});
const cancel = Effect.fnUntraced(function* (order: Order) { // reported
	yield* order.cancel();
});
const client = (order: Order) => new Client(order.url); // reported
const pack = (order: Order) => { // reported
	order.packed = true;
};
const repack = // reported
	(order: Order) =>
	(lid: Lid): void =>
		order.close(lid);
const discount = (order: Order) => { // reported
	order.price -= 1;
};
const reopen = (order: Order) => { // reported
	delete order.closed;
};
const settled = async (order: Order) => order.settled; // reported
const refreshed = () => store.getState().refresh(); // reported
const forTea = () => store.takeOrders("tea"); // reported
const sent = () => start(); // reported
async function arrived(order: Order) { // reported
	return order.arrived;
}
function* steps(order: Order) { // reported
	yield order.state;
}

const names = (placed: readonly Order[]) => placed.filter((order) => order.name.startsWith("tea")).map((order) => order.name.toUpperCase());
const slot = (shelves: ReadonlyMap<string, Shelf>, name: string) => shelves.has(name) && shelves.get(name);
const lines = (text: string) => text.replace("order:", "").split("\\n").slice(1).join(" ").toLowerCase();
const urgent = (placed: readonly Order[]) => placed.some((order) => order.urgent) && !placed.every((order) => order.labels.includes("slow"));
const last = (placed: readonly Order[]) => placed.at(-1) ?? placed.find((order) => order.urgent);
const labels = (placed: readonly Order[]) => placed.flatMap((order) => order.labels);
const belongsTo = (customer: Customer) => expect.objectContaining({ note: expect.stringContaining(customer.name) });
const state = () => store.getState();
function placedNames() {
	return state().placed.map((order) => order.name);
}
const shelf = (tea = 3) => ({ order: { ...ADA, labels: [] }, tea });
const teas = () => store.getOrders("tea");
const price = (name: string) => requireOrder(name).price;
const button = (name: string) => within(screen.getByRole("list")).queryByRole("button", { name: new RegExp(RegExp.escape(name), "u") });
function row(name: string) {
	const found = button(name)?.closest("tr");
	if (!found) {
		throw new Error("no row for " + name);
	}
	return found;
}
const both = (left: number, right: number) => left + right;

orders.it("ships", [], function* () {
	const folder = mkdtempSync("orders"); // reported: Name what the file stands for as a trait
	writeFileSync("order.json", "{}"); // reported
	symlinkSync("order.json", "latest.json"); // reported
	fs.mkdirSync(folder); // reported
	yield* Effect.promise(() => appendFile("order.log", "shipped")); // reported
	yield* copyFile("order.json", "copy.json");
	expect(readFileSync("order.json", "utf8")).toBe("{}");
});

orders.it("shows the order", [], function* ({ text }) {
	expect(document.querySelector("h1")?.textContent).toBe("Order 1"); // reported: Read it with a readout: text(target)
	document.querySelector("input")?.focus(); // reported
	expect(document.title).toBe("Order 1"); // reported
	expect(text({ role: "heading" })).toBe("Order 1");
});

orders.it("keeps the invoice", [], function* ({ document }) {
	expect(document.lines).toEqual([]);
	expect(invoice.document.title).toBe("Invoice");
});
`,
	"src/stock.unit.test.ts": `import { copyFileSync } from "node:fs";
import { it } from "vitest";
import { stock } from "#stock.ts";

const counted = () => stock.count();

it("counts", () => {
	copyFileSync("stock.json", "copy.json"); // reported
	counted();
});
`,
	"src/test-support/orders.ts": `import { mkdtempSync } from "node:fs";

export const start = () => app.start(mkdtempSync("orders"));
export const heading = () => document.querySelector("h1")?.textContent;
`,
};

ruleStory.it(
	"a story keeps its expectations and what reads them, while its kit owns setup, actions, fixture files and what the page shows",
	[repositoryShows(SHOP)],
	function* ({ check, marked }) {
		yield* check(specHelpers);

		yield* assertThat(yield* marked(), (actual) => actual.toEqual(SHOP));
	},
);
