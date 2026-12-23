import { serviceParameters } from "#rules/effect/serviceParameters.ts";
import { effectResolves } from "#test/effectPolicyFiles.ts";
import { repositoryShows, ruleStory } from "#test/ruleStory.ts";
import { serviceResolves } from "#test/serviceModelFiles.ts";
import { assertThat } from "#testing/assertThat.ts";

const SHOP = {
	"src/fabric/close.ts": `import { Effect, Exit, Scope } from "effect";
import type { State } from "./state.ts";

export const close = Effect.fn("Fabric.close")(function* (state: State, id: string) {
	const attachment = state.attachments.get(id);
	if (attachment) yield* Scope.close(attachment, Exit.void);
});
`,
	"src/fabric/execute.ts": `import { Effect } from "effect";
import { run } from "./run.ts";
import type { State } from "./state.ts";

export const execute = (state: State) =>
	Effect.fn("Fabric.execute")(function* (id: string) {
		return yield* run(state, id);
	});
`,
	"src/fabric/initialize.ts": `import { Effect, Scope } from "effect";
import type { State } from "./state.ts";

export const initialize = Effect.fn("Fabric.initialize")(function* () {
	return { attachments: new Map(), lifetime: yield* Scope.Scope } satisfies State;
})();
`,
	"src/fabric/run.ts": `import { Effect } from "effect";
import { close } from "./close.ts";
import type { State } from "./state.ts";

export const run = Effect.fn("Fabric.run")(function* (state: State, id: string) {
	yield* close(state, id);
});
`,
	"src/fabric/service.ts": `import { defineService } from "@shivaedev/service/defineService.ts";
import { initialize } from "./initialize.ts";
import { execute } from "./execute.ts";

export const Fabric = defineService({ id: "shop/Fabric", initialize, methods: (state) => ({ execute: execute(state) }), requires: [] });
`,
	"src/fabric/state.ts": `import type { Scope } from "effect";

export interface State { readonly attachments: Map<string, Scope.Closeable>; readonly lifetime: Scope.Scope }
`,
	"src/handles.ts": `import type { Fiber, Scope } from "effect";
import type * as Atom from "effect/reactivity/Atom";

export const close = (scope: Scope.Closeable) => scope;
export const observe = (fiber: Fiber.Fiber<void>) => fiber;
export const atomValue = (context: Atom.AtomContext) => context;
`,
	"src/inventory/initialize.ts": `import { Effect, Scope } from "effect";

export const initialize = Effect.gen(function* () {
	return { lifetime: yield* Scope.Scope };
});
`,
	"src/inventory/read.ts": `import { Effect, type Scope } from "effect";

interface State { readonly lifetime: Scope.Scope }
function inspect(state?: State) {
	return state?.lifetime;
}
const nested = Effect.fn("Inventory.nested")((scope: Scope.Scope) => Effect.succeed(scope));
function acquire(scope: Scope.Scope) {
	return nested(scope);
}
export const read = (state: State) =>
	Effect.fn("Inventory.read")(() => {
		inspect(state);
		return acquire(state.lifetime);
	});

export const borrowed = (scope: Scope.Scope) => scope; // reported: Parameter scope carries a service.
`,
	"src/inventory/service.ts": `import { defineService } from "@shivaedev/service/defineService.ts";
import { initialize } from "./initialize.ts";
import { read } from "./read.ts";

export const Inventory = defineService({ id: "shop/Inventory", initialize, methods: (state) => ({ read: read(state) }), requires: [] });
`,
	"src/orders/initialize.ts": `import { Effect, Scope } from "effect";

export const initialize = Effect.gen(function* () {
	return { lifetime: yield* Scope.Scope };
});
`,
	"src/orders/read.ts": `import { Effect, Scope } from "effect";

interface State { readonly lifetime: Scope.Scope }
function withHandBuilt(state: State) { // reported: Parameter state carries a service.
	return state.lifetime;
}
function withNothing(state?: State) { // reported: Parameter state carries a service.
	return state?.lifetime;
}
function withYielded(scope: Scope.Scope) { // reported: Parameter scope carries a service.
	return scope;
}
const traced = Effect.fn("Orders.traced")((scope: Scope.Scope) => Effect.succeed(scope)); // reported: Parameter scope carries a service.
export const read = (state: State) =>
	Effect.fn("Orders.read")(() => {
		traced(state.lifetime);
		return Effect.succeed([withHandBuilt(state), withNothing(state), withYielded(state.lifetime)]);
	});

export const elsewhere = Effect.gen(function* () {
	const lifetime = yield* Scope.Scope;
	yield* traced(lifetime);
	return [withHandBuilt({ lifetime }), withNothing(), withYielded(yield* Scope.Scope)];
});
export const uncalled = (state: State) => state.lifetime; // reported: Parameter state carries a service.
`,
	"src/orders/service.ts": `import { defineService } from "@shivaedev/service/defineService.ts";
import { initialize } from "./initialize.ts";
import { read } from "./read.ts";

export const Orders = defineService({ id: "shop/Orders", initialize, methods: (state) => ({ read: read(state) }), requires: [] });
`,
};

ruleStory.it(
	"effect/service-parameters lets a service hand its own state to helpers at any depth and reports a helper that anything else also calls",
	[effectResolves(), serviceResolves(), repositoryShows(SHOP)],
	function* ({ check, marked }) {
		yield* check(serviceParameters);

		yield* assertThat(yield* marked(), (actual) => actual.toEqual(SHOP));
	},
);
