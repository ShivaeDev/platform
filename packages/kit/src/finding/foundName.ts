import { called, found } from "#finding/found.ts";

// The one that somebody looks for among those that are not offered here: the one called so, or the nearest where nothing else is found.
export function foundName(names: readonly string[], typed: string | null, findsNothing: boolean): string | undefined {
	const items = names.map((label) => ({ label, more: "" }));
	const text = typed?.trim() ?? "";
	return (called(items, text) ?? (findsNothing && text !== "" ? found(items, text)[0] : undefined))?.label;
}
