import { Context, Effect } from "effect";
import type { RpcMiddleware } from "effect/rpc";
import { unauthorized } from "@shivaedev/access/refusal.ts";
import { MomentRecorder } from "@shivaedev/changes/isAhead.ts";
import { rerunMoment } from "@shivaedev/changes/rerunMoment.ts";
import { Identity, type SessionUser, type SignedIn } from "#identity.ts";
import type { IdentityFailures } from "#middleware.ts";
import { withCaller } from "#server/adapters/withCaller.ts";
import { recheckEachUpdate } from "#server/recheckEachUpdate.ts";
import { SessionPolicy } from "#server/SessionPolicy.ts";
import { callerOf, requireSession, withSessionUser } from "#server/session.ts";

export type Call = Pick<Parameters<RpcMiddleware.Any>[1], "headers" | "rpc">;

// What the session says now about somebody whose call is open. A session of anybody else ends the call.
export const callerNow = Effect.fnUntraced(function* ({ headers, rpc }: Call, id: string) {
	const session = yield* requireSession(headers, rpc._tag);
	return session.user.id === id ? yield* callerOf(session) : yield* unauthorized();
});

// Every guard for signed-in people. `admit` refuses the call or answers with what else the operation may know. It decides
// before the call, and again with the session of that moment before each update of an open stream.
export function guarded<S = never, E = never>(
	admit: (call: Call) => Effect.Effect<Context.Context<S>, E, Identity | SessionUser>,
): RpcMiddleware.RpcMiddleware<S | SignedIn, E | IdentityFailures, SessionPolicy> {
	return (effect, call) =>
		Effect.gen(function* () {
			const { id } = yield* Identity;
			const moment = rerunMoment();
			const admitted = Effect.provideService(admit(call), MomentRecorder, moment.record);
			const now = Effect.gen(function* () {
				const caller = yield* callerNow(call, id);
				return Context.merge(caller, yield* admitted.pipe(withCaller(Effect.succeed(caller))));
			});
			yield* moment.runBegins;
			return yield* effect.pipe(recheckEachUpdate(call.rpc, now, moment), withCaller(admitted));
		}).pipe(withSessionUser(call.headers, call.rpc._tag));
}

export function withPolicy<TProvides, E>(guard: RpcMiddleware.RpcMiddleware<TProvides, E, SessionPolicy>) {
	return Effect.map(
		SessionPolicy,
		(policy): RpcMiddleware.RpcMiddleware<TProvides, E, never> =>
			(effect, call) =>
				guard(effect, call).pipe(Effect.provideService(SessionPolicy, policy)),
	);
}
