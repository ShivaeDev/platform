import type { Item } from "#menu/rowsOf.ts";

// What a person reads and the ids behind it name the item, so they get the one they saw, also when others come or go while the menu is open.
export function namesOf(items: readonly Item[]) {
	const seen = new Map<string, number>();
	return items.map(({ ids, words }) => {
		const text = words + ids;
		const count = seen.get(text) ?? 0;
		seen.set(text, count + 1);
		return `${text} ${count}`;
	});
}

// The menu of a note may move it to one folder or another. What all of its items send is the note.
export function sharedIds(items: readonly Item[]) {
	const [first = [], ...others] = items.filter(({ ids }) => ids !== "").map(({ ids }) => ids.split(" "));
	return first.filter((id) => others.every((ids) => ids.includes(id))).join(" ");
}
