import * as Effect from "effect/Effect";

export function visitHttp(url: string, init: RequestInit) {
	return Effect.tryPromise((signal) =>
		fetch(url, { ...init, redirect: "manual", signal: init.signal ? AbortSignal.any([signal, init.signal]) : signal }),
	);
}
