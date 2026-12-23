import { serviceParameters } from "#rules/effect/serviceParameters.ts";
import { effectResolves } from "#test/effectPolicyFiles.ts";
import { repositoryShows, ruleStory } from "#test/ruleStory.ts";
import { assertThat } from "#testing/assertThat.ts";

const SHAPED_LIKE_DATA = {
	"src/callables.ts": `import { Context, type Effect, type Schema } from "effect";

interface Row { readonly id: string }
type Invalidate = (payload: unknown, result: unknown) => readonly Row[];
type Lookup = <T extends "get">(tag: T) => T extends "get" ? Effect.Effect<string> : never;
type Matches = (key: string) => boolean;
export class Invalidation extends Context.Service<Invalidation, Invalidate>()("shop/Invalidation") {}
export class LookupService extends Context.Service<LookupService, Lookup>()("shop/Lookup") {}
export const DefaultMatches = Context.Reference<Matches>("shop/Matches", { defaultValue: () => (key) => key.length > 0 });

export const client = (lookup: Lookup) => lookup; // reported: Parameter lookup carries a service.
export const direct = (invalidate: Invalidate) => invalidate; // reported: Parameter invalidate carries a service.
export const nested = (services: { readonly invalidate: Invalidate }) => services.invalidate; // reported: Parameter services carries a service.

export const schema = (codec: Schema.Top) => codec;
export const setting = (matches: Matches) => matches;
`,
	"src/store.ts": `import { Context, type Effect } from "effect";

interface StoreShape { readonly read: () => Effect.Effect<string> }
export class Store extends Context.Service<Store, StoreShape>()("shop/Store") {}

export const lookalike = (reader: { readonly read: () => Effect.Effect<string> }) => reader;
`,
	"src/token.ts": `import { Context, Redacted } from "effect";

export class Token extends Context.Service<Token, Redacted.Redacted<string>>()("shop/Token") {}

export const leak = (token: typeof Token) => token; // reported: Parameter token carries a service.
export const settings = (options: { readonly secret: Redacted.Redacted<string> }) => Redacted.value(options.secret);
`,
};

ruleStory.it(
	"effect/service-parameters knows a service whose shape is a function or plain data, and accepts values that only look like a service",
	[effectResolves(), repositoryShows(SHAPED_LIKE_DATA)],
	function* ({ check, marked }) {
		yield* check(serviceParameters);

		yield* assertThat(yield* marked(), (actual) => actual.toEqual(SHAPED_LIKE_DATA));
	},
);
