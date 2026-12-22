import { Context, Data, Effect, type Layer, type PubSub, type Scope } from "effect";
import { expectTypeOf } from "vitest";
import { defineService } from "#defineService.ts";
import { genericMethod } from "#genericMethod.ts";

class Declared extends Context.Service<Declared, { readonly value: string }>()("@shivaedev/service/fixture/Declared") {}

class Residual extends Context.Service<Residual, { readonly value: number }>()("@shivaedev/service/fixture/Residual") {}

export class InitializationFailure extends Data.TaggedError("InitializationFailure")<{ readonly detail: string }> {}

export class MethodFailure extends Data.TaggedError("MethodFailure")<{
	readonly detail: string;
}> {}

export class GenericFailure extends Data.TaggedError("GenericFailure")<{
	readonly detail: string;
}> {}

interface PrivateState {
	readonly prefix: string;
}

const requirements = [Declared, Residual] as const;
type Requirements<TSuccess, TFailure = never, TCallerScope extends Scope.Scope = never> = Effect.fn.Return<
	TSuccess,
	TFailure,
	Declared | Residual | TCallerScope
>;

const initialize = Effect.fn("Ordinary.initialize")(function* (): Requirements<PrivateState, InitializationFailure, Scope.Scope> {
	const declared = yield* Declared;
	yield* Residual;
	yield* Effect.addFinalizer(() => Effect.void);
	return { prefix: declared.value };
})();

export const Ordinary = defineService({
	id: "@shivaedev/service/fixture/Ordinary",
	initialize,
	methods: (_state) => ({
		read: Effect.fn("Ordinary.read")(function* (...values: number[]): Requirements<number, MethodFailure> {
			yield* Declared;
			const residual = yield* Residual;
			return values.reduce((sum, value) => sum + value, residual.value);
		}),
		subscribe: Effect.fn("Ordinary.subscribe")(function* (): Requirements<PubSub.Subscription<number>, never, Scope.Scope> {
			return yield* Effect.never;
		}),
	}),
	requires: requirements,
});

type Methods = Context.Service.Shape<typeof Ordinary>;
expectTypeOf(Ordinary.layer).toEqualTypeOf<Layer.Layer<"@shivaedev/service/fixture/Ordinary", InitializationFailure, Declared | Residual>>();
expectTypeOf<keyof Methods>().toEqualTypeOf<"read" | "subscribe">();
expectTypeOf<Methods["read"]>().toEqualTypeOf<(...values: number[]) => Effect.Effect<number, MethodFailure>>();
expectTypeOf<Methods["subscribe"]>().toEqualTypeOf<() => Effect.Effect<PubSub.Subscription<number>, never, Scope.Scope>>();

const preserve = Effect.fn("Generic.preserve")(
	<TSuccess, TFailure, TRequirements>(
		effect: Effect.Effect<TSuccess, TFailure, TRequirements>,
	): Effect.Effect<{ readonly value: TSuccess }, TFailure | GenericFailure, TRequirements> => Effect.map(effect, (value) => ({ value })),
);

export const Generic = defineService({
	id: "@shivaedev/service/fixture/Generic",
	initialize: Effect.asVoid(Declared),
	methods: () => ({ preserve: genericMethod(preserve) }),
	requires: [Declared],
});

expectTypeOf(Generic.layer).toEqualTypeOf<Layer.Layer<"@shivaedev/service/fixture/Generic", never, Declared>>();
expectTypeOf<Context.Service.Shape<typeof Generic>["preserve"]>().toEqualTypeOf<typeof preserve>();
