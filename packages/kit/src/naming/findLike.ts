import type { Drawn, Known } from "#naming/Known.ts";
import { type Beside, likeness } from "#naming/likeness.ts";
import type { Memory } from "#naming/Memory.ts";
import type { Traits } from "#naming/Name.ts";

function tracesOf({ about, kind, said, words }: Traits, { after, before }: Beside) {
	return [
		about === "" ? `words ${words}` : `about ${about}`,
		about !== "" || said === "" ? undefined : `said ${said}`,
		`after ${after?.id ?? ""}`,
		`before ${before?.id ?? ""}`,
		kind === "shown" ? "any" : undefined,
	]
		.filter((trace) => trace !== undefined)
		.map((trace) => `${kind} ${trace}`);
}

function byTrace(all: readonly Known[]) {
	const found = new Map<string, Known[]>();
	for (const known of all) {
		for (const trace of tracesOf(known.traits, known)) {
			const list = found.get(trace) ?? [];
			found.set(trace, list);
			list.push(known);
		}
	}
	return found;
}

function surest(all: Iterable<Known>, each: Drawn, beside: Beside) {
	let best: { readonly known: Known; readonly sure: number } | undefined;
	for (const known of all) {
		const sure = likeness(known, each, beside);
		if (sure > 0 && (best === undefined || sure > best.sure || (sure === best.sure && known.read > best.known.read))) {
			best = { known, sure };
		}
	}
	return best?.known;
}

// Finds who the others were, or makes them. Only those that share something are compared, so a list of a thousand rows that is replaced
// stays quick.
export function findLike(drawn: readonly Drawn[], memory: Memory) {
	if (drawn.every(({ found }) => found !== undefined)) {
		return;
	}
	const left = byTrace(memory.free());
	for (const [at, each] of drawn.entries()) {
		if (each.found !== undefined) {
			continue;
		}
		const beside = { after: drawn[at - 1]?.found, before: drawn[at + 1]?.found };
		const near = new Set(tracesOf(each.traits, beside).flatMap((trace) => left.get(trace) ?? []));
		const known = surest(
			[...near].filter((one) => memory.isFree(one)),
			each,
			beside,
		);
		memory.gives(known ?? memory.makes(each.traits), each);
	}
}
