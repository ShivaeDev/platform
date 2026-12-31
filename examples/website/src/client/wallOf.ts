import { Array as Arr } from "effect";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import * as Atom from "effect/reactivity/Atom";
import { UiAtom } from "effect/ui";
import { live } from "@shivaedev/client/ui/live.ts";
import type { ContractClient } from "@shivaedev/contract/makeClient.ts";
import { answerOf, type Heard } from "#client/wallNow.ts";
import type { Board } from "#generated/modules/chalk/Board.ts";

function valuesOf<A, E>(results: readonly AsyncResult.AsyncResult<A, E>[]) {
	return results.flatMap((result) => (AsyncResult.isSuccess(result) ? [result.value] : []));
}

function newestFirst(first: number, last: number) {
	return first > last ? [] : Arr.range(first, last).toReversed();
}

// Everything on the wall as one value. Each block of notes or rubs is a query of its own, so the server sends again only the block that changed.
export function wallOf(board: ContractClient<typeof Board>) {
	const [blocks, growing, rubs, shown] = [live(board.blocks), live(board.growing), live(board.rubs), live(board.shown)];
	const wall = Atom.make((get): Heard => {
		const [now] = valuesOf([get(blocks.family(undefined))]);
		const [lines] = valuesOf([get(growing.family(undefined))]);
		if (now === undefined || lines === undefined) {
			return { answers: [], isWhole: false, lines: [], notes: [], rubs: [] };
		}
		const noteBlocks = newestFirst(now.firstNotes, now.lastNotes).map((block) => get(shown.family({ block })));
		const rubBlocks = newestFirst(now.firstRubs, now.lastRubs).map((block) => get(rubs.family({ block })));
		const [someNotes, someRubs] = [valuesOf(noteBlocks), valuesOf(rubBlocks)];
		return {
			answers: [
				answerOf(
					lines,
					lines.lines.map(({ updatedAt }) => updatedAt),
				),
				...someNotes.map((block) =>
					answerOf(
						block,
						block.notes.flatMap(({ createdAt, liveAt, text }) => (text === null || liveAt === null ? [] : [createdAt])),
					),
				),
				...someRubs.map((block) =>
					answerOf(
						block,
						block.rubs.map(({ rubbedAt }) => rubbedAt),
					),
				),
			],
			isWhole: someNotes.length === noteBlocks.length && someRubs.length === rubBlocks.length,
			lines: lines.lines,
			notes: someNotes.flatMap(({ notes }) => notes),
			rubs: someRubs.flatMap((block) => block.rubs),
		};
	});
	return UiAtom.share(wall, { name: "Wall" });
}
