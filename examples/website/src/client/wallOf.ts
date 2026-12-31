import { Array as Arr, Schema } from "effect";
import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";
import type { SetOrGoTo } from "@shivaedev/client/ui/Asks.ts";
import { part } from "@shivaedev/client/ui/part.ts";
import type { ContractClient } from "@shivaedev/contract/makeClient.ts";
import { answerOf, type Heard } from "#client/wallNow.ts";
import type { Board } from "#generated/modules/chalk/Board.ts";

function newestFirst(first: number, last: number) {
	return first > last ? [] : Arr.range(first, last).toReversed();
}

// Draws with everything on the wall. Each block of notes or rubs is a query of its own, so the server sends again only the block that changed.
export function wallOf<C extends View.Content<SetOrGoTo, unknown>>(
	board: ContractClient<typeof Board>,
	view: (h: Html.H<SetOrGoTo>, wall: Heard) => C,
) {
	const Whole = part("Wall", {
		props: { firstNotes: Schema.Int, firstRubs: Schema.Int, lastNotes: Schema.Int, lastRubs: Schema.Int },
		queries: ({ firstNotes, firstRubs, lastNotes, lastRubs }) => ({
			growing: board.growing.query(),
			notes: newestFirst(firstNotes, lastNotes).map((block) => board.shown.query({ block })),
			rubs: newestFirst(firstRubs, lastRubs).map((block) => board.rubs.query({ block })),
		}),
		view: (h, { growing, notes, rubs }) =>
			view(h, {
				answers: [
					answerOf(
						growing,
						growing.lines.map(({ updatedAt }) => updatedAt),
					),
					...notes.map((block) =>
						answerOf(
							block,
							block.notes.flatMap(({ createdAt, liveAt, text }) => (text === null || liveAt === null ? [] : [createdAt])),
						),
					),
					...rubs.map((block) =>
						answerOf(
							block,
							block.rubs.map(({ rubbedAt }) => rubbedAt),
						),
					),
				],
				lines: growing.lines,
				notes: notes.flatMap((block) => block.notes),
				rubs: rubs.flatMap((block) => block.rubs),
			}),
	});
	return part("Blocks", { queries: () => ({ blocks: board.blocks.query() }), view: (h, { blocks }) => Whole(h, blocks) });
}
