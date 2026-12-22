import { Equal, Predicate } from "effect";
import type { Path } from "#shape.ts";

export interface PathMessage {
	readonly message: string;
	readonly path: Path;
}

export function asPath(path: string | Path): Path {
	return typeof path === "string" ? [path] : path;
}

function lookup(value: unknown, path: readonly PropertyKey[]): { readonly value: unknown } | undefined {
	let current = value;
	for (const [index, segment] of path.entries()) {
		if (typeof current !== "object" || current === null) {
			return undefined;
		}
		if (!Object.hasOwn(current, segment)) {
			return index === path.length - 1 && !Array.isArray(current) ? { value: undefined } : undefined;
		}
		current = Reflect.get(current, segment);
	}
	return { value: current };
}

function idOf(row: unknown): string | number | undefined {
	const id = Predicate.hasProperty(row, "id") ? row.id : undefined;
	return Predicate.isString(id) || Predicate.isNumber(id) ? id : undefined;
}

function soleRow(rows: readonly unknown[], id: string | number): number | undefined {
	const matches = rows.flatMap((row, index) => (idOf(row) === id ? [index] : []));
	return matches.length === 1 ? matches[0] : undefined;
}

// Where the row the path leads through stands now. A row without an id is taken to stay where it was, and rows that share one cannot be followed.
function followedRow(path: Path, previous: unknown, current: unknown): Path | undefined {
	const [name, index, ...rest] = path;
	const before = lookup(previous, [name])?.value;
	const after = lookup(current, [name])?.value;
	if (typeof index !== "number" || !Array.isArray(before) || !Array.isArray(after)) {
		return path;
	}
	const id = idOf(before[index]);
	if (id === undefined || Equal.equals(before, after)) {
		return path;
	}
	const row = soleRow(after, id);
	return row === undefined || soleRow(before, id) !== index ? undefined : [name, row, ...rest];
}

export function retainedPath(path: Path, previous: unknown, current: unknown): Path | undefined {
	const next = followedRow(path, previous, current);
	if (next === undefined) {
		return undefined;
	}
	const before = lookup(previous, path);
	const after = lookup(current, next);
	return before !== undefined && after !== undefined && Equal.equals(before.value, after.value) ? next : undefined;
}

export function pathMessageAt(messages: readonly PathMessage[], path: readonly PropertyKey[]): string | undefined {
	return messages.find((entry) => path.every((segment, index) => segment === entry.path[index]))?.message;
}
