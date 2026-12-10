import * as Effect from "effect/Effect";

// The RPC client's fetch runs each call as the visitor's own request, on the caller's services, so its clock and edge apply.
export const visitorFetch = Effect.fnUntraced(function* <E>(request: (path: string, init: RequestInit) => Effect.Effect<Response, E>) {
	const run = Effect.runPromiseWith(yield* Effect.context<never>());
	const fetchThroughVisitor: typeof globalThis.fetch = (input, init = {}) => {
		const url = input instanceof Request ? input.url : String(input);
		const { credentials: _credentials, redirect: _redirect, ...rest } = init;
		return run(request(url, rest), init.signal ? { signal: init.signal } : undefined);
	};
	return fetchThroughVisitor;
});
