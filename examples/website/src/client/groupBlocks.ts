import { Array as Arr } from "effect";

const BLOCKS_PER_GROUP = 4;
const OVERLAP_BLOCKS = 2;

function groupStart(block: number) {
	return block - (block % BLOCKS_PER_GROUP);
}

// A block is a run of 25 notes or 100 wiper paths with neighbouring ids, and each list that this returns is read by one live query, the newest first.
// New blocks change all the time and go one by one. Older ones go four at a time, because every open query costs the server memory. A block is also
// read alone until two blocks have followed its group, so that nothing is missing while the query for the group still loads.
export function groupBlocks(oldestBlock: number, newestBlock: number): readonly (readonly number[])[] {
	if (oldestBlock > newestBlock) {
		return [];
	}
	const blocks = Arr.range(oldestBlock, newestBlock);
	const singleBlocks = blocks.filter((block) => groupStart(block) + BLOCKS_PER_GROUP + OVERLAP_BLOCKS > newestBlock);
	const groupStarts = Arr.dedupe(blocks.map(groupStart)).filter((start) => start + BLOCKS_PER_GROUP <= newestBlock);
	const groups = groupStarts.map((start) => Arr.range(start, start + BLOCKS_PER_GROUP - 1));
	return [...singleBlocks.toReversed().map((block) => [block]), ...groups.toReversed()];
}
