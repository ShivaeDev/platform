import { storySpecs } from "#rules/stories/specs.ts";
import { repositoryShows, ruleStory } from "#test/ruleStory.ts";
import { assertThat } from "#testing/assertThat.ts";

const SHOP = {
	"package.json": '{ "name": "@shop/orders", "type": "module", "imports": { "#test/*": "./src/test-support/*" } }',
	"src/addresses.ts": `import { BlockList, isIP } from "node:net";
import { Headers, type HttpClient } from "effect/http";
import { Layer } from "effect";
import * as HttpStatus from "effect/http/HttpStatus";

export const live = Layer.succeed(HttpStatus, HttpStatus);
export const isPrivate = (address: string) => new BlockList().check(address);
`,
	"src/addresses.unit.test.ts": `import { expect, it } from "vitest";
import type { Client } from "pg";
import { isPrivate } from "./addresses.ts";
import { Clock } from "./openingHours.ts";
import { parcels } from "#test/parcels.ts";

it("keeps a private address", () => {
	const document = { title: "Orders" };
	expect(Clock.parse("10:00")).toBe(600);
	expect(document.title).toBe("Orders");
	expect(isPrivate(parcels[0].address)).toBe(true);
});
`,
	"src/clock.unit.test.ts": `import * as TestClock from "effect/testing/TestClock";

it("waits", () => TestClock.adjust(600)); // reported: Exercise the Effect behaviour through the package story kit
`,
	"src/deadline.ts": `import { Clock, Effect } from "effect";

export const isLate = (due: number) => Effect.map(Clock.currentTimeMillis, (now) => now > due);
`,
	"src/deadline.unit.test.ts": `import { expect, it } from "vitest";
import { remind } from "./reminders.ts"; // reported: reaches \`Clock.currentTimeMillis\` through \`src/reminders.ts -> src/deadline.ts:3\`
`,
	"src/fetching.unit.test.ts": `import { FetchHttpClient as Fetch, Headers } from "effect/http"; // reported
`,
	"src/listening.unit.test.ts": `import { createServer } from "node:net"; // reported: reaches the network (node:net)
import * as Http from "effect/http"; // reported
import * as Client from "effect/http/HttpClient"; // reported
`,
	"src/mocking.unit.test.ts": `import { vi } from "vitest";
import { Effect, Layer, Schema } from "effect";
import { prices } from "#test/prices.ts"; // reported: in src/test-support/prices.ts, which it imports through src/mocking.unit.test.ts -> src/test-support/prices.ts, mocks with vi.fn

vi.mock("./orders.ts"); // reported: Is a unit test but mocks with vi.mock. A unit test calls real code with real values
vi.resetModules();
const Order = Schema.String;
const live = Layer.succeed(Orders, orders); // reported: provides services with Layer.succeed
const program = total.pipe(Effect.provideService(Prices, prices)); // reported
`,
	"src/openingHours.ts": "export const Clock = { parse: (time: string) => Number.parseInt(time) * 60 };\n",
	"src/orders.ts": `import { writeFileSync } from "node:fs";
import { total } from "./total.ts";

export const save = (amounts: readonly number[]) => writeFileSync("orders.json", String(total(amounts)));
`,
	"src/orders.unit.test.ts": `import { spawn } from "child_process"; // reported: remove that import from the .unit file
import { save } from "./orders.ts"; // reported: split src/orders.ts: move the pure code under test into its own module
`,
	"src/page.unit.test.ts": `document.title = "Orders"; // reported: uses the DOM. A unit test runs without one
`,
	"src/paying.unit.test.ts": `import { it } from "@effect/vitest";
import { pay } from "./total.ts";

it.effect("pays", () => pay(3)); // reported
`,
	"src/querying.unit.test.ts": `import postgres from "@prisma-next/postgres/runtime"; // reported: reaches a database
`,
	"src/reminders.ts": `import { isLate } from "./deadline.ts";

export const remind = (due: number) => isLate(due);
`,
	"src/running.ts": `import { Effect } from "effect";

export const settled = (work: Effect.Effect<number>) => Effect.runSync(work);
`,
	"src/running.unit.test.ts": `import { settled } from "./running.ts"; // reported: reaches \`Effect.runSync\` through \`src/running.ts:3\`
`,
	"src/stamping.ts": `import { DateTime, Effect } from "effect";

export const stamp = (order: string) => Effect.map(DateTime.now, (now) => ({ now, order }));
export const labelled = (order: string) => order.toUpperCase();
`,
	"src/stamping.unit.test.ts": `import { Effect } from "effect";
import { stamp } from "./stamping.ts"; // reported: reaches \`DateTime.now\` through \`src/stamping.ts:3\`

it("stamps", () => expect(Effect.runSync(stamp("tea"))).toBeDefined());
`,
	"src/stampingLabels.unit.test.ts": `import { labelled } from "./stamping.ts";

it("labels", () => expect(labelled("tea")).toBe("TEA"));
`,
	"src/summing.unit.test.ts": `import { amounts } from "#test/amounts.ts"; // reported: If it reads content that ships with the app, import that content as a module, such as with import.meta.glob. Drive the engine through the package's story kit in a story, or, if the code under test is pure, give the .unit file fixtures from a test-support module that reaches no engine instead of src/test-support/amounts.ts
`,
	"src/test-support/amounts.ts": `import { readFileSync } from "node:fs";

export const amounts = JSON.parse(readFileSync("amounts.json", "utf8"));
`,
	"src/test-support/parcels.ts": `export const parcels = [{ address: "10.0.0.1" }];
`,
	"src/test-support/prices.ts": `import { vi } from "vitest";

export const currency = "EUR";
export const prices = vi.fn();
`,
	"src/total.ts": `import { Effect } from "effect";

export const pay = (amount: number) => Effect.succeed(amount);
export const total = (amounts: readonly number[]) =>
	amounts.length === 0 ? Effect.fail("nothing ordered") : Effect.succeed(amounts.reduce((sum, amount) => sum + amount));
`,
	"src/total.unit.test.ts": `import { Effect } from "effect";
import { expect, it } from "vitest";
import { total } from "./total.ts";

it("adds", () => expect(Effect.runSync(total([1, 2]))).toBe(3));
`,
};

ruleStory.it(
	"a unit test calls pure code with real values: it reaches no engine, no clock and no page, mocks nothing, and runs only Effects that need nothing",
	[repositoryShows(SHOP)],
	function* ({ check, marked }) {
		yield* check(storySpecs);

		yield* assertThat(yield* marked(), (actual) => actual.toEqual(SHOP));
	},
);
