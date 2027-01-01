import type { Item } from "#finding/offered.ts";

// Several stand before the field, where nobody hears them come and go.
export function saidOf(items: readonly Item[], before: readonly string[], after: readonly string[]) {
	const said = items.filter(({ value }) => before.includes(value) !== after.includes(value));
	return said.map(({ label, value }) => `${label}, ${after.includes(value) ? "chosen" : "removed"}`).join(". ");
}
