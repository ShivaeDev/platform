import type { BetterAuthOptions, GenericEndpointContext } from "better-auth";
import type { Effect } from "effect";
import type { hookRuntime } from "#server/better-auth/adapters/hookRuntime.ts";
import type { BetterAuthDatabaseHooks, BetterAuthHookError } from "#server/better-auth/databaseHooks.ts";

type EffectHook<TData, TResult, R> = (data: TData, endpoint: GenericEndpointContext | null) => Effect.Effect<TResult, BetterAuthHookError, R>;
interface Operation<TBefore, TAfter, TResult, R> {
	readonly after?: EffectHook<TAfter, void, R>;
	readonly before?: EffectHook<TBefore, TResult, R>;
}

export function effectHooks<R>(
	runtime: Effect.Success<ReturnType<typeof hookRuntime<R>>>,
	{ account, session, user, verification }: BetterAuthDatabaseHooks<R> = {},
): NonNullable<BetterAuthOptions["databaseHooks"]> {
	function native<TData, TResult>(hook: EffectHook<TData, TResult, R>) {
		return (data: TData, endpoint: GenericEndpointContext | null) => runtime.runHook(() => hook(data, endpoint), endpoint?.request?.signal);
	}
	function operation<TBefore, TAfter, TResult>({ after, before }: Operation<TBefore, TAfter, TResult, R> = {}) {
		return { ...(after && { after: native(after) }), ...(before && { before: native(before) }) };
	}
	return {
		account: { create: operation(account?.create), delete: operation(account?.delete), update: operation(account?.update) },
		session: { create: operation(session?.create), delete: operation(session?.delete), update: operation(session?.update) },
		user: { create: operation(user?.create), delete: operation(user?.delete), update: operation(user?.update) },
		verification: {
			create: operation(verification?.create),
			delete: operation(verification?.delete),
			update: operation(verification?.update),
		},
	};
}
