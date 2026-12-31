import { Effect } from "effect";

export const isOffline = Effect.sync(() => !navigator.onLine);

export const backOnline = Effect.callback<void>((resume) => {
	const listening = new AbortController();
	window.addEventListener("online", () => resume(Effect.void), { once: true, signal: listening.signal });
	return Effect.sync(() => listening.abort());
});
