import { Effect, type Scope, ScopedRef } from "effect";

export const deployed = Effect.fnUntraced(function* <E, R>(serve: (onPort: number) => Effect.Effect<number, E, R | Scope.Scope>) {
	const running = yield* ScopedRef.fromAcquire(serve(0));
	const port = yield* ScopedRef.get(running);
	// The old process gives its port back before the new one listens on it, and the deploy is over once the app answers again.
	const deploys = Effect.gen(function* () {
		yield* ScopedRef.set(running, Effect.succeed(port));
		yield* ScopedRef.set(running, serve(port));
		yield* Effect.tryPromise(() => fetch(`http://127.0.0.1:${port}/.well-known/oauth-protected-resource/mcp`)).pipe(Effect.retry({ times: 5 }));
	});
	return { deploys, port };
});
