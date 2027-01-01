import { Schema } from "effect";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import type { View } from "effect/ui";
import { Html } from "effect/ui/html";
import type { SetOrGoTo } from "@shivaedev/client/ui/Asks.ts";
import { asResult } from "@shivaedev/client/ui/asResult.ts";
import { part } from "@shivaedev/client/ui/part.ts";
import type { ContractClient } from "@shivaedev/contract/makeClient.ts";
import { type BoardData, statsOfAnswer } from "#client/BoardData.ts";
import { groupBlocks } from "#client/groupBlocks.ts";
import { IsGuest } from "#client/IsGuest.ts";
import type { Board } from "#generated/modules/chalk/Board.ts";

type Notes = BoardData["notes"];

const BlockRange = Schema.Struct({
	firstNoteBlock: Schema.Int,
	firstPathBlock: Schema.Int,
	lastNoteBlock: Schema.Int,
	lastPathBlock: Schema.Int,
});

function successValues<A, E>(results: readonly AsyncResult.AsyncResult<A, E>[]) {
	return results.flatMap((result) => (AsyncResult.isSuccess(result) ? [result.value] : []));
}

// For a moment a block can be in two answerStats, when it moves from a query of its own into one that reads four older blocks together.
function uniqueBy<T>(rows: readonly T[], keyOf: (row: T) => number | string): readonly T[] {
	return [...new Map(rows.map((row) => [keyOf(row), row])).values()];
}

function publicTextSaveTimes(notes: Notes) {
	return notes.filter(({ text }) => text !== null).map(({ createdAt: savedAt }) => savedAt);
}

// Reads everything on the chalkboard and passes it to `view`, again after each change: the notes, which are texts and lines in chalk, the lines that
// somebody is drawing or that the janitor, a job on the server, is removing, and the wiper paths, which erase chalk. Notes and wiper paths come in
// blocks, runs of neighbouring ids. The newest blocks have a query each and older ones share one, so the server sends little when a block changes.
// Each `part`, a component with live queries, reads for the next: first which blocks there are, then the blocks. The view never waits: until a block
// is there, its notes are missing and `hasLoaded` is false. `answerStats` has the server's times of each answer, from which the page works out how
// long the newest save took to arrive. A text counts there once the server has checked it and sends its words, and the saves of a line come with
// `lines`. Drawing a flower makes a visitor a guest. Before that they see no chalk, so nothing is read for them.
export function withBoardData<C extends View.Content<SetOrGoTo, unknown>>(
	board: ContractClient<typeof Board>,
	view: (h: Html.H<SetOrGoTo>, boardData: BoardData) => C,
) {
	const BlocksReader = part("BlocksReader", {
		props: { isGuest: Schema.Boolean, range: Schema.NullOr(BlockRange) },
		queries: ({ isGuest, range }) => {
			const noteBlockGroups = range === null ? [] : groupBlocks(range.firstNoteBlock, range.lastNoteBlock);
			const pathBlockGroups = range === null ? [] : groupBlocks(range.firstPathBlock, range.lastPathBlock);
			return {
				lineResults: isGuest ? [asResult(board.linesBeingDrawn.query())] : [],
				noteResults: noteBlockGroups.map((blocks) => asResult(board.notes.query({ blocks }))),
				pathResults: pathBlockGroups.map((blocks) => asResult(board.wiperPaths.query({ blocks }))),
			};
		},
		view: (h, { lineResults, noteResults, pathResults, range }) => {
			const lineAnswers = successValues(lineResults);
			const noteAnswers = successValues(noteResults);
			const pathAnswers = successValues(pathResults);
			const hasAllBlocks = noteAnswers.length === noteResults.length && pathAnswers.length === pathResults.length;
			const lineAnswerTimes = lineAnswers.map((answer) =>
				statsOfAnswer(
					answer,
					answer.lines.map(({ updatedAt }) => updatedAt),
				),
			);
			const noteAnswerTimes = noteAnswers.map((answer) => statsOfAnswer(answer, publicTextSaveTimes(answer.notes)));
			const pathAnswerTimes = pathAnswers.map((answer) =>
				statsOfAnswer(
					answer,
					answer.wiperPaths.map(({ savedAt }) => savedAt),
				),
			);
			return view(h, {
				answerStats: [...lineAnswerTimes, ...noteAnswerTimes, ...pathAnswerTimes],
				hasLoaded: range !== null && lineAnswers.length > 0 && hasAllBlocks,
				lines: lineAnswers.flatMap(({ lines }) => lines),
				notes: uniqueBy(
					noteAnswers.flatMap(({ notes }) => notes),
					({ id }) => id,
				),
				wiperPaths: uniqueBy(
					pathAnswers.flatMap(({ wiperPaths }) => wiperPaths),
					({ key }) => key,
				),
			});
		},
	});
	const BlockRangeReader = part("BlockRangeReader", {
		props: { isGuest: Schema.Boolean },
		queries: ({ isGuest }) => ({ rangeResults: isGuest ? [asResult(board.blockRange.query())] : [] }),
		view: (h, { isGuest, rangeResults }) => BlocksReader(h, { isGuest, range: successValues(rangeResults)[0] ?? null }),
	});
	const BoardReader = Html.component({
		message: Schema.Never,
		model: Schema.Struct({}),
		name: "BoardReader",
		reads: { isGuest: IsGuest },
	}).make({ init: () => ({}), update: {}, view: (h) => BlockRangeReader(h, { isGuest: h.reads.isGuest }) });
	return <M>(h: Html.H<M>) => BoardReader(h, {});
}
