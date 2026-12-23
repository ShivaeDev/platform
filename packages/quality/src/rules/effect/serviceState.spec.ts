import { serviceModel } from "#rules/effect/serviceModel.ts";
import { effectResolves } from "#test/effectPolicyFiles.ts";
import { repositoryShows, ruleStory } from "#test/ruleStory.ts";
import { serviceResolves } from "#test/serviceModelFiles.ts";
import { assertThat } from "#testing/assertThat.ts";

const SHOP = {
	"src/borrowed.ts": `import { Cache, Effect, Ref, Scope } from "effect";
import * as HttpClient from "effect/http/HttpClient";
import * as SqlClient from "effect/sql/SqlClient";
import { defineService } from "@shivaedev/service/defineService.ts";
import { buildClient } from "./buildClient.ts";
import { Subject as CallerWithClient } from "./callerWithClient.ts";
import { Ledger, OptionalSettings, Prefix, Settings, Store, type StoreShape } from "./services.ts";

const methods = () => ({});
const acquire = Effect.fnUntraced(function* () {
	return yield* Store;
});

export const Key = defineService({
	id: "shop/Key",
	initialize: Store, // reported: Initializer state carries a dependency. Declare it in requires and yield it in each operation.
	methods,
	requires: [Store],
});
export const Repository = defineService({
	id: "shop/Repository",
	initialize: Effect.gen(function* () { // reported
		return yield* Store;
	}),
	methods,
	requires: [Store],
});
export const LaterStore = defineService({
	id: "shop/LaterStore",
	initialize: Ref.make<StoreShape | undefined>(undefined), // reported
	methods,
	requires: [],
});
export const StoreInRef = defineService({
	id: "shop/StoreInRef",
	initialize: Effect.gen(function* () { // reported
		return yield* Ref.make(yield* Store);
	}),
	methods,
	requires: [Store],
});
export const Bundle = defineService({
	id: "shop/Bundle",
	initialize: Effect.gen(function* () { // reported
		return { nested: { store: yield* Store } };
	}),
	methods,
	requires: [Store],
});
export const Database = defineService({
	id: "shop/Database",
	initialize: Effect.gen(function* () { // reported
		return yield* SqlClient.SqlClient;
	}),
	methods,
	requires: [SqlClient.SqlClient],
});
export const Http = defineService({
	id: "shop/Http",
	initialize: Effect.gen(function* () { // reported
		return yield* HttpClient.HttpClient;
	}),
	methods,
	requires: [HttpClient.HttpClient],
});
export const Optional = defineService({
	id: "shop/Optional",
	initialize: Effect.map(OptionalSettings, (settings) => settings), // reported
	methods,
	requires: [OptionalSettings],
});
export const Scalar = defineService({
	id: "shop/Scalar",
	initialize: Effect.gen(function* () { // reported
		return yield* Prefix;
	}),
	methods,
	requires: [Prefix],
});
export const Configured = defineService({
	id: "shop/Configured",
	initialize: Effect.gen(function* () { // reported
		return yield* Settings;
	}),
	methods,
	requires: [Settings],
});
export const Endpoint = defineService({
	id: "shop/Endpoint",
	initialize: Effect.gen(function* () { // reported
		const settings = yield* Settings;
		return { endpoint: () => settings.endpoint };
	}),
	methods,
	requires: [Settings],
});
export const StoreReader = defineService({
	id: "shop/StoreReader",
	initialize: Effect.gen(function* () { // reported
		const store = yield* Store;
		return { read: () => store.read() };
	}),
	methods,
	requires: [Store],
});
export const LedgerReader = defineService({
	id: "shop/LedgerReader",
	initialize: Effect.gen(function* () { // reported
		const ledger = yield* Ledger;
		return { read: () => ledger.read() };
	}),
	methods,
	requires: [Ledger],
});
export const Factory = defineService({
	id: "shop/Factory",
	initialize: acquire(), // reported
	methods,
	requires: [Store],
});
export const CallerClient = defineService({
	id: "shop/CallerClient",
	initialize: Effect.gen(function* () { // reported
		return yield* CallerWithClient;
	}),
	methods,
	requires: [CallerWithClient],
});
export const Client = defineService({
	id: "shop/Client",
	initialize: buildClient, // reported
	methods,
	requires: [SqlClient.SqlClient],
});
export const Attachments = defineService({
	id: "shop/Attachments",
	initialize: Effect.gen(function* () { // reported
		const scope = yield* Scope.Scope;
		const admission = yield* Ref.make(true);
		const store = yield* Store;
		return { admit: () => Ref.get(admission), attachments: new Map<string, Scope.Closeable>(), read: () => store.read(), scope };
	}),
	methods,
	requires: [Store],
});
export const Accounts = defineService({
	id: "shop/Accounts",
	initialize: Effect.gen(function* () { // reported
		const store = yield* Store;
		const accounts = yield* Cache.make({ capacity: 16, lookup: (_key: string) => store.read(), requireServicesAt: "lookup" });
		return { accounts };
	}),
	methods,
	requires: [Store],
});
`,
	"src/buildClient.ts": `import { Effect } from "effect";
import * as SqlClient from "effect/sql/SqlClient";

export const buildClient = Effect.gen(function* () {
	const sql = yield* SqlClient.SqlClient;
	return { read: () => sql\`select 1\` };
});
`,
	"src/callerWithClient.ts": `import { Context } from "effect";
import type { StoreShape } from "./services.ts";

export class Subject extends Context.Service<Subject, { readonly client: StoreShape }>()("shop/CallerWithClient") {}
`,
	"src/owned.ts": `import { Cache, Deferred, Effect, Exit, Ref, Scope, Semaphore } from "effect";
import { defineService } from "@shivaedev/service/defineService.ts";
import { Store, Subject } from "./services.ts";

const methods = () => ({});
const load = Effect.fn("Shop.load")(function* () {
	return yield* (yield* Store).read();
});

export const Count = defineService({ id: "shop/Count", initialize: Ref.make(0), methods, requires: [] });
export const Lock = defineService({ id: "shop/Lock", initialize: Semaphore.make(1), methods, requires: [] });
export const OwnScope = defineService({ id: "shop/OwnScope", initialize: Scope.make(), methods, requires: [] });
export const LayerScope = defineService({
	id: "shop/LayerScope",
	initialize: Effect.gen(function* () {
		return yield* Scope.Scope;
	}),
	methods,
	requires: [],
});
export const Counter = defineService({
	id: "shop/Counter",
	initialize: Effect.gen(function* () {
		const count = yield* Ref.make(0);
		return { read: () => Ref.get(count) };
	}),
	methods,
	requires: [],
});
export const Handle = defineService({
	id: "shop/Handle",
	initialize: Effect.acquireRelease(Effect.sync(() => ({ close: () => Effect.void })), (handle) => handle.close()),
	methods,
	requires: [],
});
export const Caller = defineService({
	id: "shop/Caller",
	initialize: Effect.gen(function* () {
		return { caller: yield* Subject };
	}),
	methods,
	requires: [Subject],
});
export const AliasedCaller = defineService({
	id: "shop/AliasedCaller",
	initialize: Effect.gen(function* () {
		const ActingUser = Subject;
		return { caller: yield* ActingUser };
	}),
	methods,
	requires: [Subject],
});
export const CallerCache = defineService({
	id: "shop/CallerCache",
	initialize: Effect.gen(function* () {
		const caller = yield* Subject;
		return { cache: new Map<string, string>(), callerId: caller.id, count: yield* Ref.make(0) };
	}),
	methods,
	requires: [Subject],
});
export const Today = defineService({
	id: "shop/Today",
	initialize: Effect.gen(function* () {
		return { today: yield* Effect.cached(load()) };
	}),
	methods,
	requires: [Store],
});
export const Accounts = defineService({
	id: "shop/Accounts",
	initialize: Effect.gen(function* () {
		const accounts = yield* Cache.make({ capacity: 16, lookup: (_key: string) => load(), requireServicesAt: "lookup" });
		return { accounts };
	}),
	methods,
	requires: [Store],
});
export const Attachments = defineService({
	id: "shop/Attachments",
	initialize: Effect.gen(function* () {
		const scope = yield* Scope.make();
		const layerScope = yield* Scope.Scope;
		const attachments = new Map<string, Scope.Closeable>();
		const pending = new Map<string, Deferred.Deferred<void>>();
		const admission = yield* Ref.make(true);
		const handle = yield* Effect.acquireRelease(Effect.sync(() => ({ close: () => {} })), (opened) => Effect.sync(() => opened.close()));
		return { admit: () => Ref.get(admission), attachments, close: () => Scope.close(scope, Exit.void), handle, layerScope, pending, scope };
	}),
	methods,
	requires: [],
});
`,
	"src/services.ts": `import { Context, Effect } from "effect";

export interface StoreShape { readonly read: () => Effect.Effect<string> }
export class Store extends Context.Service<Store, StoreShape>()("shop/Store") {}
export class Ledger extends Context.Service<Ledger, Pick<StoreShape, "read">>()("shop/Ledger") {}
export class Settings extends Context.Service<Settings, { readonly endpoint: string }>()("shop/Settings") {}
export class OptionalSettings extends Context.Service<OptionalSettings, { readonly endpoint?: string }>()("shop/OptionalSettings") {}
export class Prefix extends Context.Service<Prefix, string>()("shop/Prefix") {}
export class Subject extends Context.Service<Subject, { readonly id: string }>()("shop/Subject") {}
`,
};

ruleStory.it(
	"effect/service-model reports every initializer that keeps a service, its configuration or a closure over one, and accepts state the service owns and the caller's data",
	[effectResolves(), serviceResolves(), repositoryShows(SHOP)],
	function* ({ check, marked }) {
		yield* check(serviceModel);

		yield* assertThat(yield* marked(), (actual) => actual.toEqual(SHOP));
	},
);
