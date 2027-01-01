// The rows in the order that somebody chose. One that came since then stands behind the row that it follows on the page.
export function inOrder<Row extends { readonly id: string }>(rows: readonly Row[], order: readonly string[]) {
	const shown = order.flatMap((id) => rows.find((row) => row.id === id) ?? []);
	for (const [at, row] of rows.entries()) {
		if (!order.includes(row.id)) {
			shown.splice(shown.findIndex(({ id }) => id === rows[at - 1]?.id) + 1, 0, row);
		}
	}
	return shown;
}
