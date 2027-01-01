import { Array as Arr } from "effect";

const TOGETHER = 4;
const STAYS = 2;

function startOf(block: number) {
	return block - (block % TOGETHER);
}

// Which blocks are read together, newest first. The newest ones change all the time and go one by one. Older ones go four at a time, because each query
// that is open costs the server memory in every window. A block stays by itself a little longer, so that nothing is missing while its four are read.
export function blocksOf(first: number, last: number): readonly (readonly number[])[] {
	if (first > last) {
		return [];
	}
	const single = Arr.range(first, last).filter((block) => startOf(block) + TOGETHER + STAYS > last);
	const starts = Arr.dedupe(Arr.range(first, last).map(startOf)).filter((start) => start + TOGETHER <= last);
	return [...single.toReversed().map((block) => [block]), ...starts.toReversed().map((start) => Arr.range(start, start + TOGETHER - 1))];
}
