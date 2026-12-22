import * as Effect from "effect/Effect";

// A story's page may replace the global fetch with its own, which leads back to the visitor, so a visitor keeps the first one.
export const visitHttp = Effect.sync(() => {
	const { fetch } = globalThis;
	return (url: string, init: RequestInit) =>
		Effect.tryPromise((signal) => fetch(url, { ...init, redirect: "manual", signal: init.signal ? AbortSignal.any([signal, init.signal]) : signal }));
});
