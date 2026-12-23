import { serviceParameters } from "#rules/effect/serviceParameters.ts";
import { effectResolves } from "#test/effectPolicyFiles.ts";
import { repositoryShows, ruleStory } from "#test/ruleStory.ts";
import { assertThat } from "#testing/assertThat.ts";

const SHOP = {
	"src/declared.ts": `import { Context } from "effect";
import type { Rpc, RpcGroup, RpcMiddleware } from "effect/rpc";
import type { Group } from "./group.ts";

interface Page { readonly id: string; readonly permission: RpcMiddleware.AnyService }
export function declarePage(page: Page): { readonly id: string };
export function declarePage(page: Page, group?: RpcGroup.RpcGroup<Rpc.Any>) {
	const { permission, ...definition } = page;
	return { ...definition, contract: group?.middleware(page.permission), key: permission.key };
}
export function withDeclaration(group: Group): Group {
	const nativeMiddleware = group.middleware.bind(group);
	return { middleware: (middleware: RpcMiddleware.AnyService) => withDeclaration(nativeMiddleware(middleware)) };
}
export interface Declared extends RpcGroup.RpcGroup<Rpc.Any> { middleware: <TM extends RpcMiddleware.AnyService>(middleware: TM) => Declared }
export const declare = (group: Declared): Declared => group;

interface Definition { readonly methods: () => unknown; readonly requires: readonly Context.Key<any, any>[] }
const bindRequirements = (definition: Definition) => [Context.pick(...definition.requires), definition.methods()];
export const defineThing = (definition: Definition) => bindRequirements(definition);
export const picked = (definition: { readonly requires: readonly Context.Key<any, any>[] }, ambient: Context.Context<never>) =>
	Context.pick(...definition.requires)(ambient);

export const compared = (group: Group, tag?: RpcMiddleware.AnyService) => (tag === undefined ? group : group.middleware(tag));
export const reversed = (group: Group, tag?: RpcMiddleware.AnyService) => (undefined !== tag ? group.middleware(tag) : group);
export const chained = (group: Group, options?: { readonly middleware?: RpcMiddleware.AnyService }) =>
	options?.middleware === undefined ? group : group.middleware(options.middleware);
`,
	"src/group.ts": `import type { RpcMiddleware } from "effect/rpc";

export interface Group { middleware: (middleware: RpcMiddleware.AnyService) => Group }
`,
	"src/store.ts": `import { Context, type Effect } from "effect";

export interface StoreShape { readonly read: () => Effect.Effect<string> }
export class Store extends Context.Service<Store, StoreShape>()("shop/Store") {}
`,
	"src/used.ts": `import { type Context, Effect } from "effect";
import type { RpcMiddleware } from "effect/rpc";
import type { Group } from "./group.ts";
import type { Store, StoreShape } from "./store.ts";

export function readHandlers<TService>(queues: readonly string[], service: Context.Service<TService, StoreShape>) { // reported: Parameter service carries a service.
	return { read: Effect.fn("Shop.read")(function* () { return [queues, yield* service]; }) };
}
export const both = (group: Group, tag: RpcMiddleware.AnyService) => // reported: Parameter tag carries a service.
	Effect.gen(function* () {
		group.middleware(tag);
		return yield* tag;
	});
export const piped = (group: Group, tag: RpcMiddleware.AnyService) => [group.middleware(tag), tag.pipe()]; // reported: Parameter tag carries
export const notMiddleware = (holder: { middleware: (tag: unknown) => void }, tag: typeof Store) => holder.middleware(tag); // reported: Parameter tag carries
const readsTag = (reading: { readonly tag: typeof Store }) => Effect.gen(function* () { return yield* reading.tag; }); // reported: Parameter reading carries
export const forwards = (forwarded: { readonly tag: typeof Store }) => readsTag(forwarded); // reported: Parameter forwarded carries
export const unused = (tag: RpcMiddleware.AnyService) => 1; // reported: Parameter tag carries
export const shorthand = (group: Group, tag: RpcMiddleware.AnyService) => [group.middleware(tag), { tag }]; // reported: Parameter tag carries
export const onlyCompared = (group: Group, tag?: RpcMiddleware.AnyService) => (tag === undefined ? undefined : group); // reported: Parameter tag carries
export const returned = (group: Group, tag?: RpcMiddleware.AnyService) => (tag === undefined ? group : [group.middleware(tag), tag]); // reported: Parameter tag carries
export const stored = (group: Group, tag?: RpcMiddleware.AnyService) => { // reported: Parameter tag carries
	if (tag !== undefined) group.middleware(tag);
	return { tag };
};
`,
};

ruleStory.it(
	"effect/service-parameters accepts a tag that a function only declares as middleware or picks from a Context, also after a presence check, and reports one that it reads, stores, returns or passes to anything else",
	[effectResolves(), repositoryShows(SHOP)],
	function* ({ check, marked }) {
		yield* check(serviceParameters);

		yield* assertThat(yield* marked(), (actual) => actual.toEqual(SHOP));
	},
);
