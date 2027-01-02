import { makeComboboxFilter } from "effect/ui/kit";

interface Item {
	// What somebody may look for that the list does not show.
	readonly hidden?: string;
	readonly label: string;
	readonly more: string;
}

const { contains, startsWith } = makeComboboxFilter();

function isCalled({ label, more }: Item, typed: string) {
	return [label, more].some((part) => startsWith(part, typed) && startsWith(typed, part));
}

function isShown({ label, more }: Item, word: string) {
	return contains(label, word) || contains(more, word);
}

export function called<I extends Item>(items: readonly I[], typed: string): I | undefined {
	const [one, other] = typed.trim() === "" ? [] : items.filter((item) => isCalled(item, typed.trim()));
	return other === undefined ? one : undefined;
}

// Each typed word stands in the name or in what is beside it. The item that is called just that comes first, then what starts with the first word.
export function found<I extends Item>(items: readonly I[], typed: string): readonly I[] {
	const words = typed.split(/\s+/u).filter((word) => /[^\p{P}]/u.test(word));
	const [first = ""] = words;
	const all = words.join(" ");
	function rank(item: Item) {
		if (isCalled(item, all)) {
			return 0;
		}
		if (startsWith(item.label, first)) {
			return 1;
		}
		return words.every((word) => isShown(item, word)) ? 2 : 3;
	}
	if (first === "") {
		return items;
	}
	return items
		.filter((item) => words.every((word) => isShown(item, word) || contains(item.hidden ?? "", word)))
		.map((item) => ({ item, rank: rank(item) }))
		.toSorted((one, other) => one.rank - other.rank)
		.map(({ item }) => item);
}
