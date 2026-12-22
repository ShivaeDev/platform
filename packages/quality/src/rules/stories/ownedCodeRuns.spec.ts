import { adapterOnlyFakes } from "#rules/stories/adapterOnlyFakes.ts";
import { withMarks, withoutMarks } from "#test/annotated.ts";
import { repositoryHas, ruleStory } from "#test/ruleStory.ts";
import { assertThat } from "#testing/assertThat.ts";

const SHOP = {
	"node_modules/@shivaedev/http/package.json": '{ "name": "@shivaedev/http", "exports": { "./*": "./*" } }',
	"node_modules/@shivaedev/http/service.ts": `import { defineService } from "@shivaedev/service/defineService.ts";

export const Http = defineService({ id: "http/Http" });
`,
	"package.json": '{ "name": "shop", "imports": { "#mail": "./src/adapters/mail.ts", "#orders": "./src/orders.ts" } }',
	"src/adapters/mail.ts": `import { defineService } from "@shivaedev/service/defineService.ts";

export const mail = { send: () => 1 };
export const Mail = defineService({ id: "shop/Mail", methods: () => mail });
`,
	"src/modules.spec.ts": `import { vi } from "vitest";

vi.mock("./orders.ts"); // reported: Replaces owned code in src/orders.ts outside adapters/. Exercise the real module or service
vi.mock("#orders", () => ({ prices: {} })); // reported
vi.mock(import("./orders.ts")); // reported
vi.mock("./adapters/mail.ts");
vi.mock("#mail");
vi.mock("node:fs");
vi.mock("shiki");
`,
	"src/orders.ts": `import { Context } from "effect";
import { defineService } from "@shivaedev/service/defineService.ts";

export const prices = { load: async () => 1, total: () => 1 };
export const Orders = defineService({ id: "shop/Orders", methods: () => prices });
export const Currency = Context.Reference("shop/Currency", { defaultValue: () => "EUR" });
`,
	"src/published.ts": 'export { Currency, Orders, prices } from "./orders.ts";\n',
	"src/server.ts": `import { Layer } from "effect";
import { Orders } from "./orders.ts";

export const demo = Layer.succeed(Orders, { total: () => 2 });
`,
	"src/services.spec.ts": `import { Effect, FileSystem, Layer } from "effect";
import { Http } from "@shivaedev/http/service.ts";
import { defineService } from "@shivaedev/service/defineService.ts";
import { Mail } from "./adapters/mail.ts";
import { Currency, Orders, prices } from "./published.ts";
import { fakePrices } from "./test-support/fakePrices.ts";

const Fixture = defineService({ id: "shop/Fixture" });
const cheap = { total: () => 0 };

Layer.succeed(Orders, { total: () => 2 }); // reported: src/orders.ts
Layer.succeed(Orders)({ total: () => 2 }); // reported
Layer.succeed(Orders, Orders.of({ total: () => 2 })); // reported
Layer.effect(Orders, Effect.succeed({ total: () => 2 })); // reported
Layer.effect(Orders, Effect.fail("unavailable")); // reported
Layer.effect(Orders, Effect.sync(() => ({ total: () => 2 }))); // reported
Layer.effect(Orders, Effect.gen(function* () { return yield* readPrices; })); // reported
Layer.effect(Orders, Effect.die("unused")); // reported
Layer.sync(Orders, () => ({ total: () => 2 })); // reported
Layer.mock(Orders, { total: () => 2 }); // reported
Effect.provideService(Orders, cheap); // reported
Effect.provideService(program, Orders, fakePrices); // reported
Effect.provideServiceEffect(Orders, Effect.map(readPrices, () => ({ total: () => 2 }))); // reported

Effect.flatMap(Orders, (orders) => orders.total());
Effect.provideService(Currency, { symbol: "$" });
Layer.succeed(Orders, prices);
Layer.succeed(Mail, { send: () => 2 });
Layer.succeed(Http, { get: () => 2 });
Layer.succeed(FileSystem.FileSystem, {});
Layer.succeed(Fixture, {});
`,
	"src/spies.spec.ts": `import * as fs from "node:fs";
import { vi } from "vitest";
import { mail } from "./adapters/mail.ts";
import * as orders from "./orders.ts";
import { prices } from "./published.ts";
import * as engine from "./test-support/fakePrices.ts";

vi.spyOn(prices, "total").mockReturnValue(2); // reported: src/orders.ts
vi.spyOn(prices, "total").mockImplementation(() => 2); // reported
vi.spyOn(prices, "load").mockResolvedValueOnce(2).mockResolvedValue(3); // reported
vi.spyOn(prices, "load").mockRejectedValue(new Error("offline")); // reported
vi.spyOn(orders, "Orders").mockReturnValue({}); // reported
vi.spyOn(engine, "fakePrices").mockReturnValue({}); // reported: src/test-support/fakePrices.ts

const total = vi.spyOn(prices, "total"); // reported
total.mockReturnValueOnce(2);
total.mockRestore();

const load = vi.fn(prices.load);
load.mockResolvedValueOnce(2);

vi.spyOn(mail, "send").mockReturnValue(2);
vi.spyOn(fs, "readFileSync").mockImplementation(() => "");
vi.spyOn(globalThis, "fetch").mockRejectedValueOnce(new Error("offline"));
vi.spyOn(Date, "now").mockReturnValue(1000);
`,
	"src/test-support/fakePrices.ts": "export const fakePrices = { total: () => 2 };\n",
	"src/test-support/offline.ts": `import { vi } from "vitest";

vi.mock("../orders.ts"); // reported
`,
};

ruleStory.it(
	"a test fakes only adapters, outside libraries and the platform, and runs the modules and services its repository owns",
	[repositoryHas(...withoutMarks(SHOP))],
	function* ({ check }) {
		const findings = yield* check(adapterOnlyFakes);

		yield* assertThat(withMarks(SHOP, findings), (actual) => actual.toEqual(SHOP));
	},
);
