import { serviceParameters } from "#rules/effect/serviceParameters.ts";
import { carries, effectResolves } from "#test/effectPolicyFiles.ts";
import { repositoryShows, ruleStory } from "#test/ruleStory.ts";
import { storyKitResolves } from "#test/storyKitResolves.ts";
import { assertThat } from "#testing/assertThat.ts";

const SHOP = {
	"src/adapters/store.ts": `import type { Store } from "../store.ts";

export const direct = (store: Store) => store; // reported: ${carries("store")}
`,
	"src/callbacks.ts": `import { Effect } from "effect";
import { Store, type StoreShape } from "./store.ts";

function consume(read: (store: StoreShape) => Effect.Effect<string>) {
	return Effect.flatMap(Store, read);
}
const consumeInEffect = Effect.fnUntraced(function* (read: (store: StoreShape) => Effect.Effect<string>) {
	return yield* Effect.flatMap(Store, read);
});
consume((store) => store.read());
consume((store: StoreShape) => store.read());
consumeInEffect((store: StoreShape) => store.read());

export function isStore(store: StoreShape | undefined): store is StoreShape {
	return store !== undefined;
}
`,
	"src/clients.ts": `import { Effect } from "effect";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import type * as AtomRpc from "effect/reactivity/AtomRpc";
import type { Rpc } from "effect/rpc";
import type { StoreShape } from "./store.ts";

type Registry = AtomRegistry.AtomRegistry;
type Client = AtomRpc.AtomRpcClient<unknown, string, Rpc.Any>;

const owners = new WeakMap<Registry, () => void>();
export function register(registry: Registry, recheck: () => void): () => void {
	owners.set(registry, recheck);
	return () => owners.delete(registry);
}
export function bindingOwner(scope: string | undefined, registry?: Registry) {
	return scope === undefined ? undefined : { registry };
}
export function queryRoute<TContext extends { readonly registry: Registry } = { readonly registry: Registry }>(load: (registry: Registry) => void) {
	return { loader: (context: { readonly context: TContext }) => load(context.context.registry) };
}
export function operations(service: Client, owner: { readonly registry: Registry } | undefined) {
	const run = (effect: Effect.Effect<unknown, unknown>) =>
		owner === undefined ? effect : Effect.suspend(() => AtomRegistry.getResult(owner.registry, service.runtime.atom(effect)));
	return { run };
}

export const traced = Effect.fn(function* (registry: Registry) { // reported: Parameter registry carries
	return registry;
});
export const named = Effect.fn("Shop.named")(function* (client: Client) { // reported: Parameter client carries
	return client;
});
export const inner = Effect.gen(function* () {
	return (registry: Registry) => registry; // reported: Parameter registry carries
});
export const mixed = (held: { readonly registry: Registry; readonly store: StoreShape }) => held.registry; // reported: Parameter held carries
`,
	"src/computations.ts": `import { Context, Effect, Layer, Schema, Stream } from "effect";
import { Store, type StoreShape } from "./store.ts";

const Limits = Schema.Struct({ workers: Schema.Number });
type Limits = typeof Limits.Type;
export class LimitSettings extends Context.Service<LimitSettings, Limits>()("shop/LimitSettings") {}
export class Other extends Context.Service<Other, { run: (store: StoreShape) => Effect.Effect<string> }>()("shop/Other") {}

export const doubled = (limits: Limits) => limits.workers * 2;
export const computation = (work: Effect.Effect<string, never, Store>) => work;
export const stream = (work: Stream.Stream<string, never, Store>) => work;
export const empty = (services: Context.Context<never>) => services;
export const constrainedEmpty = <T extends never>(services: Context.Context<T>) => services;
export const parts = (layers: { readonly main: Layer.Layer<Store> }) => layers.main;
export const layer = (store: StoreShape) => Layer.succeed(Store)(store);
export const unwrappedLayer = (store: StoreShape) => Layer.unwrap(Effect.succeed(Layer.succeed(Store)(store)));
export const curriedLayer = () => (store: StoreShape) => Layer.succeed(Store)(store);
export const implementation = { run: (store: StoreShape) => store.read() } satisfies Context.Service.Shape<typeof Other>;
`,
	"src/plumbing.ts": `import { Context, Effect, type FileSystem } from "effect";
import type { Store, StoreShape } from "./store.ts";

interface LedgerShape { readonly read: () => Effect.Effect<string> }
type Renamed = LedgerShape;
interface Wrapper { readonly store: Renamed }
export class Ledger extends Context.Service<Ledger, LedgerShape>()("shop/Ledger") {}

export const direct = (store: Store) => store; // reported: Parameter store carries a service.
export const shape = (store: StoreShape) => store; // reported: Parameter store carries
export const alias = (store: Renamed) => store; // reported: Parameter store carries
export const key = (store: typeof Store) => store; // reported: Parameter store carries
export const instance = (store: typeof Store.Service) => store; // reported: Parameter store carries
export const indexed = (store: Store["Service"]) => store; // reported: Parameter store carries
export const yielded = (store: Effect.Success<typeof Store>) => store; // reported: Parameter store carries
export const collection = (stores: readonly StoreShape[]) => stores; // reported: Parameter stores carries
export const constrained = <T extends Renamed>(store: T) => store; // reported: Parameter store carries
export const destructured = ({ store }: Wrapper) => store; // reported: Parameter { store } carries
export const native = (fs: FileSystem.FileSystem) => fs; // reported: Parameter fs carries
export function context(services: Context.Context<Store>) { // reported: Parameter services carries
	return services;
}

const local = (store: Renamed) => store; // reported: Parameter store carries
export { local as renamed };
const shorthand = (store: Renamed) => store; // reported: Parameter store carries
export const exposed = { shorthand };
const methods = { run: (store: Renamed) => store }; // reported: Parameter store carries
export const methodAlias = methods.run;
export const optional = () => true ? ((store: Renamed) => store) : undefined; // reported: Parameter store carries
export const factory = () => ({ run: (store: Renamed) => store }); // reported: Parameter store carries
export const tuple = () => [(store: Renamed) => store] as const; // reported: Parameter store carries
export const nested = () => ({ factory: () => ({ run: ({ store }: Wrapper) => store }) }); // reported: Parameter { store } carries
export class Client {
	run(store: Renamed) { // reported: Parameter store carries
		return store;
	}
}
export default (store: Renamed) => store; // reported: Parameter store carries

function privateOperation(store: StoreShape) { // reported: Parameter store carries
	return store.read();
}
const privateEffect = Effect.fnUntraced(function* (store: StoreShape) { // reported: Parameter store carries
	return yield* store.read();
});
export const wrapped = Effect.fn("Shop.wrapped")(function* (store: StoreShape) { // reported: Parameter store carries
	return yield* store.read();
});
`,
	"src/references.ts": `import { Context, type Effect } from "effect";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import type { TestSpecification } from "vitest/node";
import type { StoreShape } from "./store.ts";

interface Options { readonly cache?: string }
interface OptionalBehavior { readonly read?: () => Effect.Effect<string> }
interface RequiredData { readonly value: string }
interface OptionalServiceData { readonly value?: string; readonly read?: () => Effect.Effect<string> }

export const RequestDefaults = FetchHttpClient.RequestInit;
export const Defaults = Context.Reference<Options>("shop/Defaults", { defaultValue: () => ({}) });
export const Behavior = Context.Reference<OptionalBehavior>("shop/Behavior", { defaultValue: () => ({}) });
export const Required = Context.Reference<RequiredData>("shop/Required", { defaultValue: () => ({ value: "" }) });
export const BrowserFetch = Context.Reference<typeof globalThis.fetch>("shop/BrowserFetch", { defaultValue: () => globalThis.fetch });
export class DataService extends Context.Service<DataService, OptionalServiceData>()("shop/DataService") {}

export const request = (options: RequestInit) => options;
export const specification = (test: TestSpecification) => test.moduleId;
export const settings = (options: Options) => options;
export const behavior = (optional: OptionalBehavior) => optional;
export const required = (data: RequiredData) => data;

export const fetching = (fetchKey: typeof BrowserFetch) => fetchKey; // reported: Parameter fetchKey carries
export const data = (serviceData: OptionalServiceData) => serviceData; // reported: Parameter serviceData carries
export const carried = (held: { readonly options?: Options; readonly store?: StoreShape }) => held; // reported: Parameter held carries
`,
	"src/store.ts": `import { Context, type Effect } from "effect";

export interface StoreShape { readonly read: () => Effect.Effect<string> }
export class Store extends Context.Service<Store, StoreShape>()("shop/Store") {}
`,
	"src/story.ts": `import { Effect } from "effect";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { Store, type StoreShape } from "./store.ts";
import type { EngineState } from "./test-support/engineState.ts";

const kit = storyKit({
	create: () => Effect.gen(function* () { return { store: yield* Store }; }),
	inspect: (engine) => ({ store: engine.store }),
	name: "Shop",
	stages: ["ready"],
	verbs: (engine) => ({ ask: (run: (store: StoreShape) => Effect.Effect<string>) => run(engine.store), read: () => engine.store.read() }),
});
export const ready = kit.trait("ready", "the store is ready", (engine) => engine.store.read());
kit.it("runs a story", [], function* ({ ask }) {
	yield* ask((store) => store.read());
	function helper(store: StoreShape) { // reported: Parameter store carries
		return store.read();
	}
});
export function inspect(state: EngineState) {
	return state.count;
}
`,
	"src/test-support/engineState.ts": `import { Context } from "effect";

export interface EngineState { readonly count: number }
export class FixtureState extends Context.Service<FixtureState, EngineState>()("shop/FixtureState") {}
`,
	"src/test-support/store.ts": `import type { Store } from "../store.ts";

export const direct = (store: Store) => store;
`,
};

ruleStory.it(
	"effect/service-parameters reports a service in any function's parameters and accepts computations, callbacks, Layer constructors, service implementations, the settings a Reference holds and the client handles of plain functions",
	[effectResolves(), storyKitResolves(), repositoryShows(SHOP)],
	function* ({ check, marked }) {
		yield* check(serviceParameters);

		yield* assertThat(yield* marked(), (actual) => actual.toEqual(SHOP));
	},
);
