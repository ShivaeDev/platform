import type { ArrangedTable } from "#arrangeTable.ts";

export const HEARD = { down: "descending", up: "ascending" } as const;

// Not every screen reader says a new `aria-sort`, and none that the first order is back.
export function orderInWords<M>({ columns, order }: ArrangedTable<M>) {
	const by = columns.find(({ key }) => key === order?.key);
	return by === undefined || order === undefined ? "Not sorted" : `Sorted by ${by.name}, ${HEARD[order.way]}`;
}
