import { Effect, Layer, Option } from "effect";
import type { RpcMiddleware } from "effect/rpc";
import { OptionalIdentity } from "#identity.ts";
import { type IdentityFailures, MaybeAuthenticated } from "#middleware.ts";
import { callerNow, withPolicy } from "#server/guarded.ts";
import { recheckEachUpdate } from "#server/recheckEachUpdate.ts";
import type { SessionPolicy } from "#server/SessionPolicy.ts";
import { asCaller, resolveSession } from "#server/session.ts";

const guard: RpcMiddleware.RpcMiddleware<OptionalIdentity, IdentityFailures, SessionPolicy> = (effect, call) =>
	Effect.flatMap(
		resolveSession(call.headers, call.rpc._tag),
		Option.match({
			onNone: () => Effect.provideService(effect, OptionalIdentity, Option.none()),
			onSome: (session) => {
				const { id } = session.user;
				return effect.pipe(
					recheckEachUpdate(call.rpc, callerNow(call, session)),
					Effect.provideService(OptionalIdentity, Option.some({ id })),
					asCaller(session),
				);
			},
		}),
	);

export function maybeAuthenticatedLayer() {
	return Layer.effect(MaybeAuthenticated, withPolicy(guard));
}
