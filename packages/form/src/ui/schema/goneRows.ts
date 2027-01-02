import { keyOf, type RowDraft, rowsIn, withGone } from "#ui/schema/rows.ts";

function lastGone(rows: readonly RowDraft[]): number {
	return Math.max(0, ...rows.map(({ gone = 0 }) => gone));
}

export function withoutRow(rows: readonly RowDraft[], key: string): readonly RowDraft[] {
	return rows.map((row) => (keyOf(row) === key ? { ...row, gone: lastGone(rows) + 1 } : row));
}

// The row that was removed last, and the place that it would get back.
export function goneLast(draft: unknown): { readonly at: number; readonly row: RowDraft } | undefined {
	const rows = withGone(draft);
	const last = rows.findIndex(({ gone }) => gone !== undefined && gone === lastGone(rows));
	const row = rows[last];
	return row && { at: rowsIn(rows.slice(0, last)).length, row };
}

export function withRowBack(rows: readonly RowDraft[]): readonly RowDraft[] {
	const back = goneLast(rows)?.row;
	return rows.map((row) => {
		const { gone: _, ...stays } = row;
		return row === back ? { ...stays, back: true } : row;
	});
}

export function withAllBack(rows: readonly RowDraft[]): readonly RowDraft[] {
	return rows.map(({ gone: _, ...stays }) => stays);
}
