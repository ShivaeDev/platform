import { AsyncLocalStorage } from "node:async_hooks";
import { APIError } from "better-auth/api";
import { type Cause, Context, Data, Effect, type Exit, Result } from "effect";
import { authCall } from "#server/adapters/authCall.ts";
import type { BetterAuthHookError } from "#server/better-auth/databaseHooks.ts";

export class HookRefusal extends Data.TaggedError("HookRefusal")<BetterAuthHookError> {}

interface RequestState<R> {
	cause?: Cause.Cause<never>;
	readonly context: Context.Context<R>;
	refusal?: HookRefusal;
}

export const hookRuntime = Effect.fnUntraced(function* <R>() {
	const context = yield* Effect.context<R>();
	const requests = new AsyncLocalStorage<RequestState<R>>();
	return {
		// A policy of the mount logs and traces with the request it decides, so it runs in that request's context.
		exitOf: <A, E>(policy: Effect.Effect<A, E>, signal: AbortSignal | undefined): Promise<Exit.Exit<A, E>> =>
			Effect.runPromiseWith(requests.getStore()?.context ?? context)(Effect.exit(policy), { signal }),
		logs: (line: Effect.Effect<void>) => {
			Effect.runForkWith(requests.getStore()?.context ?? context)(line);
		},
		runHook: async <A>(hook: () => Effect.Effect<A, BetterAuthHookError, R>, signal: AbortSignal | undefined): Promise<A> => {
			const request = requests.getStore();
			function remember(cause: Cause.Cause<never>) {
				return Effect.sync(() => {
					if (request !== undefined) {
						request.cause = cause;
					}
				});
			}
			const result = await Effect.runPromiseWith(request?.context ?? context)(Effect.suspend(hook).pipe(Effect.result, Effect.tapCause(remember)), {
				signal,
			});
			if (Result.isFailure(result)) {
				if (request !== undefined) {
					request.refusal = new HookRefusal(result.failure);
				}
				throw new APIError("FORBIDDEN", { code: result.failure.code, message: result.failure.message });
			}
			return result.success;
		},
		runRequest: <A>(request: (signal: AbortSignal) => Promise<A>) =>
			Effect.withFiber((fiber) =>
				Effect.gen(function* () {
					const state: RequestState<R> = {
						context: Context.merge(context, fiber.context),
					};
					const exit = yield* Effect.exit(authCall((signal) => requests.run(state, () => request(signal))));
					if (state.cause !== undefined) {
						return yield* Effect.failCause(state.cause);
					}
					if (state.refusal !== undefined) {
						return yield* Effect.fail(state.refusal);
					}
					return yield* exit;
				}),
			),
	};
});

export type PolicyRuntime = Pick<Effect.Success<ReturnType<typeof hookRuntime>>, "exitOf" | "logs">;
