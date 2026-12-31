import type { Drawn, Known } from "#naming/Known.ts";
import type { Memory } from "#naming/Memory.ts";
import type { Traits } from "#naming/Name.ts";

function readLast(all: readonly Known[]) {
	return all.reduce<Known | undefined>((last, known) => (last === undefined || known.read > last.read ? known : last), undefined);
}

// Finds those that did not change. Where more of a kind stand there than were drawn, one is gone or `h.lazy` drew the others before, and only
// what stands beside each can tell.
export function findSame(drawn: readonly Drawn[], memory: Memory, by: (traits: Traits) => string) {
	const open = drawn.filter(({ crowded, found }) => found === undefined && !crowded);
	for (const [text, equal] of Map.groupBy(open, ({ traits }) => by(traits))) {
		const standing = equal
			.slice(0, 1)
			.flatMap(({ traits }) => memory.alike(traits).filter((known) => memory.isFree(known) && by(known.traits) === text));
		const isCrowded = standing.filter((known) => memory.stoodLast(known)).length > equal.length;
		for (const each of equal) {
			each.crowded = isCrowded;
			const known = isCrowded ? undefined : readLast(standing.filter((one) => memory.isFree(one)));
			if (known !== undefined) {
				memory.gives(known, each);
			}
		}
	}
}
