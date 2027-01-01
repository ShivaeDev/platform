import { Array as Arr, Schema } from "effect";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import * as Atom from "effect/reactivity/Atom";
import { UiAtom, type View } from "effect/ui";
import { Html } from "effect/ui/html";
import type { ContractQuery } from "@shivaedev/contract/Bound.ts";
import type { ContractClient } from "@shivaedev/contract/makeClient.ts";
import { type BoardData, statsOfAnswer } from "#client/BoardData.ts";
import { groupBlocks } from "#client/groupBlocks.ts";
import type { Board } from "#generated/modules/chalk/Board.ts";

const EMPTY_BOARD: BoardData = { answerStats: [], hasLoaded: false, isFull: false, lines: [], notes: [], wiperPaths: [] };

function uniqueBy<T>(rows: readonly T[], keyOf: (row: T) => number | string): readonly T[] {
	return [...new Map(rows.map((row) => [keyOf(row), row])).values()];
}

// Reads everything on the chalkboard and passes it to `view`, again after each change. Notes are texts and finished lines; `lines` are those that
// somebody is drawing or that the janitor, a job on the server, is removing; wiper paths erase chalk. Notes and wiper paths come in blocks, runs of
// neighbouring ids. The newest blocks have a query each and older ones share one, so the server sends little when a block changes. `answerStats` are
// figures about the server that came with the answers. The view never waits: until a block is there, its notes are missing and `hasLoaded` is false.
// Only visitors with a session see chalk, and nobody for whom the board is full: more people are here than the server can keep up to date.
export function withBoardData<C extends View.Content<never, unknown>>(
	board: ContractClient<typeof Board>,
	session: Atom.Atom<AsyncResult.AsyncResult<unknown, unknown>>,
	view: (h: Html.H<never>, boardData: BoardData) => C,
) {
	const boardData = Atom.make((get): BoardData => {
		function answersTo<A>(queries: readonly ContractQuery<A, unknown, unknown>[]) {
			return Arr.getSomes(queries.map((query) => AsyncResult.value(get(query))));
		}
		const hasSession = AsyncResult.getOrElse(get(session), () => null) !== null;
		if (!hasSession) {
			return EMPTY_BOARD;
		}
		const [people] = answersTo([board.peopleOnline.query()]);
		if (people === undefined) {
			return EMPTY_BOARD;
		}
		if (people.isBoardFull) {
			return { ...EMPTY_BOARD, isFull: true };
		}
		const lineQueries = [board.linesBeingDrawn.query()];
		const lineAnswers = answersTo(lineQueries);
		const [range] = answersTo([board.blockRange.query()]);
		if (range === undefined) {
			return EMPTY_BOARD;
		}
		const noteQueries = groupBlocks(range.firstNoteBlock, range.lastNoteBlock).map((blocks) => board.notes.query({ blocks }));
		const pathQueries = groupBlocks(range.firstPathBlock, range.lastPathBlock).map((blocks) => board.wiperPaths.query({ blocks }));
		const noteAnswers = answersTo(noteQueries);
		const pathAnswers = answersTo(pathQueries);
		const answers = [...lineAnswers, ...noteAnswers, ...pathAnswers];
		const notes = noteAnswers.flatMap((answer) => answer.notes);
		const wiperPaths = pathAnswers.flatMap((answer) => answer.wiperPaths);
		return {
			answerStats: answers.map(statsOfAnswer),
			hasLoaded: answers.length === lineQueries.length + noteQueries.length + pathQueries.length,
			isFull: false,
			lines: lineAnswers.flatMap(({ lines }) => lines),
			// A block that moves from its own query into a shared one is in both answers for a moment.
			notes: uniqueBy(notes, ({ id }) => id),
			wiperPaths: uniqueBy(wiperPaths, ({ key }) => key),
		};
	});
	const BoardReader = Html.component({
		message: Schema.Never,
		model: Schema.Struct({}),
		name: "BoardReader",
		reads: { boardData: UiAtom.share(boardData, { name: "BoardData" }) },
	}).make({ init: () => ({}), update: {}, view: (h) => view(h, h.reads.boardData) });
	return <M>(h: Html.H<M>) => BoardReader(h, {});
}
