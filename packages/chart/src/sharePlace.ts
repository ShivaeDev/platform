import type { ReadMark, Span } from "#readMarks.ts";

export function ends({ from, to }: Span) {
	return [Math.min(from, to), Math.max(from, to)] as const;
}

// Whether the bars of each row can stand in one place, because they follow each other or only one has a value.
export function sharePlace(bars: readonly ReadMark[], rows: readonly unknown[]) {
	if (bars.length < 2) {
		return true;
	}
	const reached = bars.flatMap(({ spans }) => spans.flatMap((span) => (span === undefined ? [] : ends(span))));
	// Moments are measured one by one, so two bars may overlap by less than anybody sees.
	const unseen = reached.reduce((most, each) => Math.max(most, Math.abs(each)), 0) / 200;
	return rows.every((_, row) => {
		const found = bars.flatMap(({ spans }) => spans[row] ?? []).map(ends);
		const ordered = found.toSorted(([one], [other]) => one - other);
		return ordered.every(([low], place) => {
			const [began, ended] = ordered[place - 1] ?? [low, low];
			return low >= ended - Math.min(unseen, (ended - began) / 2);
		});
	});
}
