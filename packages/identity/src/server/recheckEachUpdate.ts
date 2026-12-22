import { Context, Deferred, Effect, Option } from "effect";
import { type Rpc, RpcSchema } from "effect/rpc";
import { unauthorized } from "@shivaedev/access/refusal.ts";
import { SessionUser, SessionUserWithProviderAccounts } from "#identity.ts";
import { decodeSessionUser } from "#server/decodeSessionUser.ts";
import { providerAccountsUser } from "#server/providerAccountsUser.ts";
import { SessionRecheck } from "#server/SessionRecheck.ts";
import type { SessionShape } from "#server/session.ts";

const currentUser = Effect.fnUntraced(function* <TSession extends SessionShape, E, R>(
	id: string,
	lookup: Effect.Effect<Option.Option<TSession>, E, R>,
) {
	const session = yield* lookup;
	if (Option.isNone(session) || session.value.user.id !== id) {
		return yield* unauthorized();
	}
	let current: Context.Context<never> = Context.empty();
	if (Option.isSome(yield* Effect.serviceOption(SessionUser))) {
		current = Context.add(current, SessionUser, yield* decodeSessionUser(session.value.user));
	}
	if (Option.isSome(yield* Effect.serviceOption(SessionUserWithProviderAccounts))) {
		current = Context.add(current, SessionUserWithProviderAccounts, yield* providerAccountsUser(session.value.user));
	}
	return current;
});

export function recheckEachUpdate<TSession extends SessionShape, TLookupError, TLookupServices>(
	rpc: Rpc.AnyWithProps,
	id: string,
	lookup: Effect.Effect<Option.Option<TSession>, TLookupError, TLookupServices>,
) {
	const check = currentUser(id, lookup);
	return <A, E, R>(effect: Effect.Effect<A, E, R>) => {
		if (!RpcSchema.isStreamSchema(rpc.successSchema)) {
			return effect;
		}
		return Effect.gen(function* () {
			const services = yield* Effect.context<TLookupServices>();
			const outer = yield* SessionRecheck;
			const refused = yield* Deferred.make<never, Effect.Error<typeof check>>();
			const recheck = check.pipe(
				Effect.provideContext(services),
				Effect.catch((error) => Effect.andThen(Deferred.fail(refused, error), Effect.never)),
			);
			return yield* Effect.raceFirst(
				Effect.provideService(
					effect,
					SessionRecheck,
					Effect.zipWith(outer, recheck, (before, now) => Context.merge(before, now)),
				),
				Deferred.await(refused),
			);
		});
	};
}
