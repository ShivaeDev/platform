import type { Effect, Option } from "effect";
import type { OptionalIdentity, SignedIn } from "@shivaedev/identity/identity.ts";
import type { Subject } from "@shivaedev/identity/subject.ts";
import type { AppModule } from "#AppModule.ts";
import type { Part } from "#ModuleLayer.ts";
import type { Missing, ProcessServices, Queues, Registered } from "#providedModules.ts";

type Caller = OptionalIdentity | SignedIn | Subject;
type HandOverEffect<TModules extends readonly AppModule[]> = ReturnType<Part<TModules[number], "beforeAccountDeletion">>;
export type HandOverServices<TModules extends readonly AppModule[]> = Effect.Services<HandOverEffect<TModules>>;
type HandOverWithoutCaller<TRequirements> = [Extract<TRequirements, Caller>] extends [never]
	? unknown
	: { readonly "beforeAccountDeletion runs without a signed-in person. Take the person from its userId": never };
// A list or an Option of Effects runs as little as a single one, and any says nothing about what it holds.
type Unrun<TSuccess> = 0 extends TSuccess & 1
	? never
	:
			| Extract<TSuccess, Effect.Effect<unknown, unknown, unknown>>
			| (TSuccess extends readonly (infer TItem)[] ? Extract<TItem, Effect.Effect<unknown, unknown, unknown>> : never)
			| (TSuccess extends Option.Some<infer TValue> ? Extract<TValue, Effect.Effect<unknown, unknown, unknown>> : never);
type RunHandOver<TSuccess> = [Unrun<TSuccess>] extends [never]
	? unknown
	: {
			readonly "beforeAccountDeletion returns an Effect that nobody runs. Write yield* in front of it, Effect.forEach for a list, or flatMap instead of map": never;
		};
type ProvidedHandOver<TMissing> = [TMissing] extends [never]
	? unknown
	: {
			readonly "beforeAccountDeletion needs a service that no registration provides. A missing queue needs its worker in a registration's jobs": readonly [
				TMissing,
			];
		};

// A registration typed as AppModule needs unknown, and ExactModules or the host's own check names it.
export type CheckedHandOvers<TModules extends readonly AppModule[]> = number extends TModules["length"]
	? unknown
	: HandOverWithoutCaller<HandOverServices<TModules>> &
			RunHandOver<Effect.Success<HandOverEffect<TModules>>> &
			ProvidedHandOver<Missing<Exclude<HandOverServices<TModules>, Caller>, Registered<TModules> | ProcessServices, Queues<TModules>>>;
