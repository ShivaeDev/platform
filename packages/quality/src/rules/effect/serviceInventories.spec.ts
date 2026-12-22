import { serviceDefinitionAssembly } from "#rules/effect/serviceDefinitionAssembly.ts";
import { markedLines } from "#test/markedLines.ts";
import { repositoryHas, ruleStory } from "#test/ruleStory.ts";
import { assertThat } from "#testing/assertThat.ts";

const INVENTORIES = {
	content: `import { Effect } from "effect";
import * as Fx from "effect/Effect";
import { defineService as assemble } from "@shivaedev/service/defineService.ts";
import { genericMethod } from "@shivaedev/service/genericMethod.ts";
import { initialize } from "#initialize.ts";
import { preserve, read, remember, reset } from "#operations.ts";
export const Inventory = assemble({ id: "demo/Inventory", initialize, methods: (state) => ({ preserve: genericMethod(preserve), read: read(state), remember: genericMethod(remember(state)), "re-set": reset }), requires: [] });
export const Stateless = assemble({ id: "demo/Stateless", initialize: Effect.void, methods: () => ({ reset }), requires: [] });
export const Native = assemble({ id: "demo/Native", initialize: Fx.void, methods: () => { return { reset }; }, requires: [] });
`,
	path: "src/inventory/service.ts",
};

const HIDDEN = {
	content: `import { Effect } from "effect";
import { defineService } from "@shivaedev/service/defineService.ts";
import * as Definitions from "@shivaedev/service/defineService.ts"; // reported
import { genericMethod } from "@shivaedev/service/genericMethod.ts";
import { initialize } from "#initialize.ts";
import { reset } from "#operations.ts";
const local = Effect.void;
const operations = { reset };
const config = { id: "demo/Hidden", initialize, methods: operations };
const alias = defineService; // reported
export const Hidden = defineService(config); // reported
export const Spread = defineService({ ...config }); // reported
export const Computed = defineService({ ["initialize"]: initialize }); // reported
export const LocalInitializer = defineService({ initialize: local }); // reported
export const InlineInitializer = defineService({ initialize: Effect.succeed(0) }); // reported
export const HiddenOperations = defineService({ methods: () => operations }); // reported
export const Setup = defineService({ methods: () => { const hidden = 1; return { reset }; } }); // reported
export const OperationSpread = defineService({ methods: () => ({ ...operations }) }); // reported
export const ComputedOperation = defineService({ methods: () => ({ ["reset"]: reset }) }); // reported
export const InlineOperation = defineService({ methods: () => ({ reset: () => Effect.void }) }); // reported
export const LocalOperation = defineService({ methods: () => ({ reset: local }) }); // reported
export const InlineGeneric = defineService({ methods: () => ({ reset: genericMethod((value) => value) }) }); // reported
export const helper = () => Effect.void; // reported
`,
	path: "src/hidden/service.ts",
};

const LATE = {
	content: `import { defineService } from "@shivaedev/service/defineService.ts"; // reported
export const late = () => defineService({ id: "demo/Late" }); // reported
`,
	path: "src/late.ts",
};

ruleStory.it(
	"effect/service-definition-assembly accepts an inventory of imported operations and reports everything that hides one or implements it in place",
	[repositoryHas(INVENTORIES, HIDDEN, LATE)],
	function* ({ check, locations }) {
		yield* check(serviceDefinitionAssembly);

		yield* assertThat(new Set(yield* locations()), (actual) => actual.toEqual(new Set(markedLines(HIDDEN, LATE))));
	},
);
