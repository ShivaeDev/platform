import { Equal } from "effect";

export type Entries = Readonly<Record<string, unknown>>;

export interface Draft<TValues> {
	readonly baseline: TValues;
	readonly current: TValues;
	readonly settled: Entries;
}

// A field that was absent before the edit has the origin undefined.
export type Origins<TValues> = { readonly [TKey in keyof TValues]?: TValues[TKey] | undefined };

function sameField(left: Entries, right: Entries, name: string): boolean {
	return Object.hasOwn(left, name) === Object.hasOwn(right, name) && Equal.equals(left[name], right[name]);
}

export function untouched({ baseline, current, settled }: Draft<Entries>, name: string): boolean {
	return sameField(current, baseline, name) || (Object.hasOwn(settled, name) && sameField(current, settled, name));
}

export function editedFields(held: Draft<Entries>): readonly string[] {
	return Object.keys({ ...held.baseline, ...held.current }).filter((name) => !untouched(held, name));
}

export function changed(held: Draft<Entries>): boolean {
	return editedFields(held).length > 0;
}

export function picked<TValues>(values: Origins<TValues>, names: readonly string[]): Origins<TValues>;
export function picked(values: Entries, names: readonly string[]): Entries {
	return Object.fromEntries(names.map((name) => [name, values[name]]));
}

export function merged<TValues>(held: Draft<TValues>, incoming: TValues): TValues;
export function merged(held: Draft<Entries>, incoming: Entries): unknown {
	const result: Record<string, unknown> = {};
	for (const name of Object.keys({ ...held.current, ...incoming })) {
		const source = untouched(held, name) ? incoming : held.current;
		if (Object.hasOwn(source, name)) {
			result[name] = source[name];
		}
	}
	return result;
}

function matching(current: Entries, submitted: Entries): Entries {
	return Object.fromEntries(Object.entries(submitted).filter(([name]) => sameField(current, submitted, name)));
}

export function mergeObserved<TValues>(current: TValues, incoming: TValues, local: ReadonlySet<string>): TValues;
export function mergeObserved(current: Entries, incoming: Entries, local: ReadonlySet<string>): unknown {
	const result: Record<string, unknown> = {};
	for (const name of Object.keys({ ...current, ...incoming })) {
		const source = local.has(name) ? current : incoming;
		if (Object.hasOwn(source, name)) {
			result[name] = source[name];
		}
	}
	return result;
}

export function changedFields(previous: Entries, current: Entries): readonly string[] {
	return Object.keys({ ...previous, ...current }).filter((name) => !sameField(previous, current, name));
}

// A refresh that overtook the save may predate it; only where it already shows the saved value is it known to be the save's result.
function adoptedFromRefresh(held: Draft<Entries>, submitted: Entries, incoming: Entries): Entries {
	const result: Record<string, unknown> = {};
	for (const name of Object.keys({ ...held.current, ...held.baseline })) {
		const source = sameField(held.current, submitted, name) && sameField(held.baseline, incoming, name) ? held.baseline : held.current;
		if (Object.hasOwn(source, name)) {
			result[name] = source[name];
		}
	}
	return result;
}

export function accepted<TValues extends Entries>(held: Draft<TValues>, baseline: TValues, submitted: TValues, incoming?: TValues): Draft<TValues>;
export function accepted(held: Draft<Entries>, baseline: Entries, submitted: Entries, incoming?: Entries): Draft<Entries> {
	if (held.baseline !== baseline) {
		const current = incoming === undefined ? held.current : adoptedFromRefresh(held, submitted, incoming);
		return { ...held, current, settled: matching(current, submitted) };
	}
	return {
		...held,
		baseline: incoming ?? submitted,
		current: incoming === undefined ? held.current : merged({ ...held, baseline: submitted, settled: {} }, incoming),
		settled: {},
	};
}
