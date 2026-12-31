export interface Invalidation {
	readonly key: unknown;
	readonly publication: "local" | "shared";
}

export function keysOf(changes: readonly Invalidation[]) {
	return [...new Set(changes.map((change) => change.key))];
}
