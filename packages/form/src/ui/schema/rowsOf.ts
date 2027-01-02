import { Equal, Predicate } from "effect";
import { KEY, keyOf, type RowDraft, rowsIn, withGone } from "#ui/schema/rows.ts";

function idIn(value: unknown): unknown {
	return Predicate.hasProperty(value, "id") ? value.id : undefined;
}

function isSameRow(one: unknown, other: unknown): boolean {
	const id = idIn(one);
	const otherId = idIn(other);
	return id === undefined || otherId === undefined ? Equal.equals(one, other) : id === otherId;
}

// The rows of a record. One that `stood` in the record before is called as it was there.
export function rowsOf(values: readonly unknown[], stood?: unknown): readonly RowDraft[] {
	const before = withGone(stood);
	const free = [...rowsIn(before), ...before.filter(({ gone }) => gone !== undefined)];
	const known = values.map((value) => {
		const at = free.findIndex(({ from }) => isSameRow(from, value));
		return at === -1 ? undefined : free.splice(at, 1).map(keyOf)[0];
	});
	const changed = rowsIn(before).length === values.length ? rowsIn(free).map(keyOf).values() : undefined;
	const taken = new Set(before.map(keyOf));
	const unused = Array.from({ length: taken.size + values.length }, (_, at) => `${at}`)
		.filter((key) => !taken.has(key))
		.values();
	const rows = known.map((key, at): RowDraft => ({ from: values[at], [KEY]: key ?? changed?.next().value ?? unused.next().value ?? "" }));
	const removed = free.filter(({ gone }) => gone !== undefined);
	return removed.reduce<readonly RowDraft[]>((all, row) => all.toSpliced(before.indexOf(row), 0, row), rows);
}
