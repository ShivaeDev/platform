import { expect } from "vitest";
import { serviceParameters } from "#rules/effect/serviceParameters.ts";
import { effectResolves } from "#test/effectPolicyFiles.ts";
import { repositoryShows, ruleStory } from "#test/ruleStory.ts";

const SHOP = {
	"src/declared.ts": `import { Context } from "effect";
import type { RpcMiddleware } from "effect/rpc";
import type { Store, StoreShape } from "./store.ts";

interface Group { readonly middleware: (middleware: RpcMiddleware.AnyService) => Group }
interface Queue<TName extends string> extends Context.Key<TName, StoreShape> { readonly name: TName }
interface Definition { readonly middleware?: RpcMiddleware.AnyServiceWithProps; readonly requires: readonly Context.Key<any, any>[] }
export const declare = (group: Group, tag: RpcMiddleware.AnyService) => group.middleware(tag);
export const pick = (definition: Definition, ambient: Context.Context<never>) => Context.pick(...definition.requires)(ambient);
export const later = <TName extends string>(queue: Queue<TName>, jobs: readonly Queue<string>[]) => [queue, ...jobs];
export const named = (tag: typeof Store) => [tag]; // reported: Parameter tag carries a service.
export const shaped = <TService>(tag: Context.Service<TService, StoreShape>) => [tag]; // reported: Parameter tag carries a service.
`,
	"src/store.ts": `import { Context, type Effect } from "effect";

export interface StoreShape { readonly read: () => Effect.Effect<string> }
export class Store extends Context.Service<Store, StoreShape>()("shop/Store") {}
`,
};

ruleStory.it(
	"effect/service-parameters accepts a tag that stands for any service, which a function can only declare, and a queue, whose Effects still ask for it, and reports the tag of a named service",
	[effectResolves(), repositoryShows(SHOP)],
	function* ({ check, marked }) {
		yield* check(serviceParameters);

		expect(yield* marked()).toStrictEqual(SHOP);
	},
);
