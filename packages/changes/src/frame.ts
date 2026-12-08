import { Effect } from "effect";

export interface Buffer<A> {
	readonly changes: Map<unknown, A>;
	open: boolean;
	readonly parent: Buffer<A> | undefined;
}

export function makeBuffer<A>(parent: Buffer<A> | undefined): Buffer<A> {
	return { changes: new Map(), open: true, parent };
}

export function settled(name: string): Effect.Effect<never> {
	return Effect.die(new Error(`${name}: changes arrived after their transaction settled; record them before the transaction body returns`));
}

export function add<A>(name: string, buffer: Buffer<A>, entries: Iterable<readonly [unknown, A]>): Effect.Effect<void> {
	return buffer.open
		? Effect.sync(() => {
				for (const [key, change] of entries) {
					if (!buffer.changes.has(key)) {
						buffer.changes.set(key, change);
					}
				}
			})
		: settled(name);
}

export function keyed<A>(changes: Iterable<A>, keyOf: (change: A) => unknown): Map<unknown, A> {
	const entries = new Map<unknown, A>();
	for (const change of changes) {
		const key = keyOf(change);
		if (!entries.has(key)) {
			entries.set(key, change);
		}
	}
	return entries;
}

export function commitHook<A, E, R>(
	name: string,
	buffer: Buffer<A>,
	hook: (changes: readonly A[]) => Effect.Effect<void, E, R>,
): Effect.Effect<void, E, R> {
	return Effect.suspend(() => {
		if (!buffer.open) {
			return settled(name);
		}
		if (buffer.parent !== undefined || buffer.changes.size === 0) {
			return Effect.void;
		}
		return hook([...buffer.changes.values()]);
	});
}
