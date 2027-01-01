import { Schema } from "effect";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import type { View } from "effect/ui";
import { Html } from "effect/ui/html";
import type { SetOrGoTo } from "@shivaedev/client/ui/Asks.ts";
import { asResult } from "@shivaedev/client/ui/asResult.ts";
import { part } from "@shivaedev/client/ui/part.ts";
import type { ContractClient } from "@shivaedev/contract/makeClient.ts";
import { blocksOf } from "#client/blocksOf.ts";
import { IsIn } from "#client/IsIn.ts";
import { answerOf, type Heard } from "#client/wallNow.ts";
import type { Board } from "#generated/modules/chalk/Board.ts";

function valuesOf<A, E>(results: readonly AsyncResult.AsyncResult<A, E>[]) {
	return results.flatMap((result) => (AsyncResult.isSuccess(result) ? [result.value] : []));
}

// A block can come twice for a moment, by itself and together with others.
function onceEach<T>(rows: readonly T[], keyOf: (row: T) => number | string): readonly T[] {
	return [...new Map(rows.map((row) => [keyOf(row), row])).values()];
}

const Range = Schema.Struct({ firstNotes: Schema.Int, firstRubs: Schema.Int, lastNotes: Schema.Int, lastRubs: Schema.Int });

// Draws with everything on the wall. Each block of notes or rubs is a query of its own, so the server sends again only the block that changed.
// Nobody reads any of it before they have drawn a flower.
// A new block begins while people draw, so the page never waits for one: what is not read yet is only missing.
export function wallOf<C extends View.Content<SetOrGoTo, unknown>>(
	board: ContractClient<typeof Board>,
	view: (h: Html.H<SetOrGoTo>, wall: Heard) => C,
) {
	const Whole = part("Wall", {
		props: { isIn: Schema.Boolean, range: Schema.NullOr(Range) },
		queries: ({ isIn: reads, range }) => ({
			growing: reads ? [asResult(board.growing.query())] : [],
			notes: range === null ? [] : blocksOf(range.firstNotes, range.lastNotes).map((blocks) => asResult(board.shown.query({ blocks }))),
			rubs: range === null ? [] : blocksOf(range.firstRubs, range.lastRubs).map((blocks) => asResult(board.rubs.query({ blocks }))),
		}),
		view: (h, { growing, notes, range, rubs }) => {
			const [lines, someNotes, someRubs] = [valuesOf(growing), valuesOf(notes), valuesOf(rubs)];
			return view(h, {
				answers: [
					...lines.map((each) =>
						answerOf(
							each,
							each.lines.map(({ updatedAt }) => updatedAt),
						),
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
				isWhole: range !== null && lines.length > 0 && someNotes.length === notes.length && someRubs.length === rubs.length,
				lines: lines.flatMap((each) => each.lines),
				notes: onceEach(
					someNotes.flatMap((block) => block.notes),
					({ id }) => id,
				),
				rubs: onceEach(
					someRubs.flatMap((block) => block.rubs),
					({ key }) => key,
				),
			});
		},
	});
	const Blocks = part("Blocks", {
		props: { isIn: Schema.Boolean },
		queries: (props) => ({ blocks: props.isIn ? [asResult(board.blocks.query())] : [] }),
		view: (h, { blocks }) => Whole(h, { isIn: blocks.length > 0, range: valuesOf(blocks)[0] ?? null }),
	});
	const Gate = Html.component({
		message: Schema.Never,
		model: Schema.Struct({}),
		name: "Gate",
		reads: { isIn: IsIn },
	}).make({ init: () => ({}), update: {}, view: (h) => Blocks(h, { isIn: h.reads.isIn }) });
	return <M>(h: Html.H<M>) => Gate(h, {});
}
