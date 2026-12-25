import { contextCapture } from "#rules/effect/contextCapture.ts";
import { effectResolves } from "#test/effectPolicyFiles.ts";
import { repositoryShows, ruleStory } from "#test/ruleStory.ts";
import { assertThat } from "#testing/assertThat.ts";

const APPLICATION = {
	"src/application.ts": `import { Context, Effect, Layer } from "effect";

class Store extends Context.Service<Store, { readonly read: Effect.Effect<string> }>()("app/Store") {}
const live = Layer.succeed(Store)({ read: Effect.succeed("ready") });
const read = Effect.flatMap(Store, (store) => store.read);

export const assembled = Effect.gen(function* () {
	const environment = yield* Layer.build(live);
	const run = Effect.runPromiseWith(environment);
	return yield* Effect.promise(() => run(read));
}).pipe(Effect.scoped);
export const ambient = Effect.gen(function* () {
	const environment = yield* Effect.context<Store>();
	const run = Effect.runPromiseWith(environment); // reported
	return yield* Effect.promise(() => run(read));
}).pipe(Effect.scoped);
export const kits = Effect.gen(function* () {
	const inherited = yield* Effect.context<Store>();
	const merged = Context.merge(inherited, yield* Layer.build(live));
	return [
		Effect.runPromiseWith(merged),
		Effect.runPromiseWith(inherited), // reported
	];
});
`,
};

ruleStory.it(
	"effect/context-capture accepts a context that a composition root builds from Layers or merges with one, and reports the ambient one",
	[effectResolves(), repositoryShows(APPLICATION)],
	function* ({ check, marked }) {
		yield* check(contextCapture);

		yield* assertThat(yield* marked(), (actual) => actual.toEqual(APPLICATION));
	},
);
