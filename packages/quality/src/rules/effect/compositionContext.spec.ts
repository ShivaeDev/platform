import { contextCapture } from "#rules/effect/contextCapture.ts";
import { effectResolves } from "#test/effectPolicyFiles.ts";
import { repositoryShows, ruleStory } from "#test/ruleStory.ts";
import { assertThat } from "#testing/assertThat.ts";

const APPLICATION = {
	"src/application.ts": `import { Context, Effect, Layer, Scope } from "effect";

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
export const provided = Effect.gen(function* () {
	const environment = yield* Effect.context<Store>();
	const run = Effect.runPromiseWith(environment);
	return yield* Effect.promise(() => run(read));
}).pipe(Effect.provide(live), Effect.scoped);
export const partlyProvided = Effect.gen(function* () {
	const environment = yield* Effect.context<Store>();
	const run = Effect.runPromiseWith(environment); // reported
	return yield* Effect.promise(() => run(read));
}).pipe(Effect.provide(Layer.empty), Effect.scoped);

export const kits = Effect.gen(function* () {
	const inherited = yield* Effect.context<Store>();
	const restart = yield* Scope.make();
	const merged = Context.merge(inherited, yield* Layer.build(live));
	const scoped = yield* Scope.provide(restart)(Layer.build(live));
	const pipedScope = yield* Layer.build(live).pipe(Scope.provide(restart));
	const pipedMerge = (yield* Layer.build(live)).pipe(Context.merge(inherited));
	return [
		Effect.runPromiseWith(merged),
		Effect.runPromiseWith(scoped),
		Effect.runPromiseWith(pipedScope),
		Effect.runPromiseWith(pipedMerge),
		Effect.runPromiseWith(inherited), // reported
	];
});
`,
};

ruleStory.it(
	"effect/context-capture accepts a context that a composition root builds from Layers, merges, scopes or fully provides, and reports the ambient one",
	[effectResolves(), repositoryShows(APPLICATION)],
	function* ({ check, marked }) {
		yield* check(contextCapture);

		yield* assertThat(yield* marked(), (actual) => actual.toEqual(APPLICATION));
	},
);
