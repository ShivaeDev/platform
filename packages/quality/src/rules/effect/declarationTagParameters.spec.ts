import { serviceParameters } from "#rules/effect/serviceParameters.ts";
import { effectResolves } from "#test/effectPolicyFiles.ts";
import { repositoryShows, ruleStory } from "#test/ruleStory.ts";
import { assertThat } from "#testing/assertThat.ts";

const SHOP = {
	"src/declared.ts": `import { Context } from "effect";
import type { RpcMiddleware } from "effect/rpc";
import type { Store, StoreShape } from "./store.ts";

interface Group { readonly middleware: (middleware: RpcMiddleware.AnyService) => Group }
interface Definition { readonly middleware?: RpcMiddleware.AnyServiceWithProps; readonly requires: readonly Context.Key<any, any>[] }
export const declare = (group: Group, tag: RpcMiddleware.AnyService) => group.middleware(tag);
export const pick = (definition: Definition, ambient: Context.Context<never>) => Context.pick(...definition.requires)(ambient);
export const named = (tag: typeof Store) => [tag]; // reported: Parameter tag carries a service.
export const shaped = <TService>(tag: Context.Service<TService, StoreShape>) => [tag]; // reported: Parameter tag carries a service.
`,
	"src/store.ts": `import { Context, type Effect } from "effect";

export interface StoreShape { readonly read: () => Effect.Effect<string> }
export class Store extends Context.Service<Store, StoreShape>()("shop/Store") {}
`,
};

ruleStory.it(
	"effect/service-parameters accepts a tag that stands for any service, which a function can only declare, and reports the tag of a named one",
	[effectResolves(), repositoryShows(SHOP)],
	function* ({ check, marked }) {
		yield* check(serviceParameters);

		yield* assertThat(yield* marked(), (actual) => actual.toEqual(SHOP));
	},
);
