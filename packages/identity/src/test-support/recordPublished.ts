import { Effect } from "effect";

export function recordPublished(published: unknown[]) {
	return (keys: readonly unknown[]) =>
		Effect.sync(() => {
			published.push(...keys);
		});
}
