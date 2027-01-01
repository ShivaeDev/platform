import type { Picking } from "#pressing/Pressing.ts";

type Order = readonly string[];

// What somebody sorts are ids, so that an order can wait for the server while the rows change. The app gets its own values back.
export function byId<M, V, A, R>(pick: Picking<M, readonly V[], A, R>, valuesOf: (order: Order) => readonly V[]): Picking<M, Order, A, R> {
	return pick.runs === undefined
		? { onPick: (order) => pick.onPick(valuesOf(order)) }
		: { onDone: pick.onDone, runs: (order) => pick.runs(valuesOf(order)) };
}
