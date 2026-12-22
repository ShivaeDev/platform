import type { Json } from "#compiler/readJson.ts";

export function member(node: Json | undefined, key: string): Json | undefined {
	return node?._tag === "Object" ? node.entries.get(key) : undefined;
}

export function entriesOf(node: Json | undefined): ReadonlyArray<readonly [string, Json]> {
	return node?._tag === "Object" ? [...node.entries] : [];
}

export function itemsOf(node: Json | undefined): readonly Json[] {
	return node?._tag === "Array" ? node.items : [];
}

export function textOf(node: Json | undefined): string | undefined {
	return node?._tag === "Value" && typeof node.value === "string" ? node.value : undefined;
}

export function isFalse(node: Json | undefined): boolean {
	return node?._tag === "Value" && node.value === false;
}
