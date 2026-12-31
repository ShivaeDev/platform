import { Effect } from "effect";

export function copyText(text: string) {
	return Effect.tryPromise(() => navigator.clipboard.writeText(text));
}
