import type { SortableListAnnouncement } from "effect/ui/kit";
import { moved } from "#sorting/moved.ts";

const DID = { Cancelled: "stays at", Dropped: "is now", Moved: "would be", PickedUp: "is picked up at" };

// Says what the row stands below, because that may be the divider that changes what the place means.
export function sayMove(names: readonly (readonly [id: string, words: string])[], { _tag, count, id, position }: SortableListAnnouncement) {
	const from = names.findIndex(([each]) => each === id);
	const above = moved(names, from, position - 1)[position - 2];
	const said = `${names[from]?.[1]} ${DID[_tag]} ${position} of ${count}${above === undefined ? "" : `, below ${above[1]}`}.`;
	return _tag === "PickedUp"
		? `${said} Move it with the arrow keys and press again, or press the button of another row to put it there. Escape leaves it.`
		: said;
}
