import { Schema } from "effect";
import { invalidationKeys, Key } from "@shivaedev/changes/keys.ts";

export interface Invalidation {
	readonly key: unknown;
	readonly publication: "local" | "shared";
}

const isKey = Schema.is(Key);

export function flatten(keys: readonly unknown[]) {
	return keys.flatMap<unknown>((key) => (isKey(key) ? invalidationKeys([key]) : [key]));
}

export function keysOf(changes: readonly Invalidation[]) {
	return [...new Set(changes.map((change) => change.key))];
}
