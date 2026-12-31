import type { Drawn, Known } from "#naming/Known.ts";
import type { Memory } from "#naming/Memory.ts";
import type { Traits } from "#naming/Name.ts";

function lookalikes(drawn: readonly Drawn[], { about, kind, said, words }: Traits) {
	return drawn
		.filter(({ traits }) => traits.kind === kind && traits.about === about && (traits.words === words || traits.said === said))
		.map((each) => ({ each, ids: each.traits.inside?.() ?? "" }));
}

export function openedAmong(drawn: readonly Drawn[], opened: Known): Known["opened"] {
	const alike = lookalikes(drawn, opened.traits);
	const at = alike.findIndex(({ each }) => each.found === opened);
	return alike[at]?.ids ? { all: alike.map(({ ids }) => ids), at } : undefined;
}

function whoFollows(drawn: readonly Drawn[], known: Known, { all, at }: NonNullable<Known["opened"]>) {
	const alike = lookalikes(drawn, known.traits);
	const nth = all.slice(0, at).filter((ids) => ids === all[at]).length;
	const same = alike.filter(({ each, ids }) => ids === all[at] && each.found === undefined);
	// What it holds may change too, as the results of a search do. It is still the same one where none of the others changed or moved.
	const isAlone = alike.length === all.length && alike.every(({ ids }, index) => index === at || ids === all[index]);
	const found = same[nth] ?? same[0] ?? (isAlone ? alike[at] : undefined);
	if (found === undefined || found.each.found !== undefined) {
		return undefined;
	}
	known.opened = { all: alike.map(({ ids }) => ids), at: alike.indexOf(found) };
	return found.each;
}

// What is open stays with its record, or is nobody else's: a person would do to one what they read of another.
export function findOpened(drawn: readonly Drawn[], memory: Memory) {
	for (const known of memory.free()) {
		if (known.opened !== undefined && memory.stoodLast(known)) {
			const follows = whoFollows(drawn, known, known.opened);
			if (follows === undefined) {
				known.turn = memory.turn;
			} else {
				memory.gives(known, follows);
			}
		}
	}
}
