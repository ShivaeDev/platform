import { Predicate } from "effect";
import type { Values } from "#ui/schema/Plan.ts";

export function valuesIn(value: unknown): Values | undefined {
	return Predicate.isObject(value) ? value : undefined;
}

export function itemsIn(value: unknown): readonly unknown[] {
	return Array.isArray(value) ? value : [];
}

export function valueAt(values: Values, path: string): unknown {
	return path.split(".").reduce<unknown>((from, name) => (Array.isArray(from) ? from[Number(name)] : valuesIn(from)?.[name]), values);
}
