import { Equal } from "effect";
import type { Values } from "#ui/schema/Plan.ts";
import type { Reading } from "#ui/schema/readPlan.ts";
import type { Drawn } from "#ui/state/Drawn.ts";

// Choices that are not here yet can't say whether a pick is one of them. What the record holds stands while the form asks what it asked for the
// record as it was saved. What only follows another field is no record: nobody has seen it there yet. Any other pick waits for its choices, and where
// nothing is asked any more, nobody sees it, so it goes. A pick that has to be made waits too, because a text that names a record would go out empty.
// Where it can't be made, `missing` says so.
export function unasked(typed: Values, { asks, asksAtFirst }: Drawn, { drafts, following }: Pick<Reading, "drafts" | "following">) {
	const all = [...asks].map(([path, { must, none, query }]) => {
		const before = asksAtFirst.get(path);
		const isSaved =
			!(path in typed || following.has(path)) && (Object.keys(typed).length === 0 || (before !== undefined && Equal.equals(before.query, query)));
		const isEmpty = Equal.equals(typed[path] ?? drafts[path] ?? none, none);
		return { isAsked: query !== undefined, isOpen: !(isSaved || isEmpty), must: must && (isEmpty || !isSaved), none, path };
	});
	return {
		left: { ...typed, ...Object.fromEntries(all.flatMap(({ isAsked, isOpen, none, path }) => (isOpen && !isAsked ? [[path, none]] : []))) },
		missing: Object.fromEntries(all.flatMap(({ isAsked, must, path }) => (must && !isAsked ? [[path, "Can't be picked yet"]] : []))),
		waits: Object.fromEntries(
			all.flatMap(({ isAsked, isOpen, must, path }) => ((isOpen || must) && isAsked ? [[path, "The choices are not there yet"]] : [])),
		),
	};
}
