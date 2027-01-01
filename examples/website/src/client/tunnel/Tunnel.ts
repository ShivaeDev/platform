import { Schema } from "effect";
import { UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { Button } from "@shivaedev/kit/Button.ts";
import { BoardData, notesWithSavedPieces } from "#client/BoardData.ts";
import { creature, JANITOR } from "#client/creature/creature.ts";
import { liveNumbers } from "#client/liveNumbers.ts";
import { sheetFrame } from "#client/sheetFrame.ts";
import { RateLimit } from "#client/tokenBucket.ts";
import { crawlersFromNotes } from "#client/tunnel/crawlersFromNotes.ts";
import { paintTunnel } from "#client/tunnel/paint.ts";
import { technicalHints } from "#client/tunnel/technicalHints.ts";

const Message = UiSchema.TaggedEnum({ PressedFastForward: {} });

// The last scene of the page, which shows what happens to chalk: every piece that anybody draws falls into a tunnel and crawls to the janitor, the
// background job that removes it after 15 minutes. Under the picture stand live numbers about the server and links to the code.
export const Tunnel = Html.component({
	message: Message,
	model: Schema.Struct({ fastForwardPresses: Schema.Int }),
	name: "Tunnel",
	props: Schema.Struct({
		boardData: BoardData,
		lastSaveDelayMs: Schema.NullOr(Schema.Number),
		ownNoteKeys: Schema.Array(Schema.Number),
		rateLimit: RateLimit,
		serverClockOffsetMs: Schema.Number,
	}),
}).make({
	init: () => ({ fastForwardPresses: 0 }),
	update: { PressedFastForward: ($) => $.evolve({ fastForwardPresses: (presses) => presses + 1 }) },
	view: (h, { fastForwardPresses }) => {
		const { boardData, rateLimit, lastSaveDelayMs, ownNoteKeys, serverClockOffsetMs } = h.props;
		const notes = notesWithSavedPieces(boardData);
		const crawlers = crawlersFromNotes(notes, ownNoteKeys);
		const sweptPieceCount = notes.reduce((sum, { sweptPieces = 0 }) => sum + sweptPieces, 0);
		const sweepCount = sweptPieceCount + notes.filter(({ stage }) => stage === "swept").length;
		const sqlStatementCount = Math.max(0, ...boardData.answerStats.map((answer) => answer.sqlStatementCount));
		return h.div.class("scene-content").children(
			sheetFrame(h, "tunnel-words").children(
				h.h2("It all gets swept."),
				h.p.class("tunnel-explanation").children("Every half second of a line crawls down here by itself, and goes 15 minutes after it was drawn."),
			),
			sheetFrame(h, "tunnel-stage").children(ownNoteKeys.length === 0 && h.span.class("tunnel-invitation").children("draw here and watch it fall")),
			h.div.class("tunnel-picture").children(
				h.canvas
					.attrs({ "aria-label": `${crawlers.length} pieces of chalk crawl through a tunnel to the janitor`, role: "img" })
					.onMount(paintTunnel({ crawlers, fastForwardPresses, serverClockOffsetMs })),
				// A new key makes a new element, so the janitor swings his wiper each time that he takes something.
				h.div
					.key(`${sweepCount}`)
					.class("janitor", sweepCount > 0 && "is-sweeping")
					.children(creature(h, JANITOR, { holding: "wiper", pose: crawlers.length === 0 ? "asleep" : "resting" })),
			),
			h.div.class("tunnel-details").children(
				Button(h, "See 15 minutes in 9 seconds", { disabled: crawlers.length === 0, variant: "outline" })
					.class("fast-forward-button")
					.on("click", Message.PressedFastForward()),
				liveNumbers(h, { lastSaveDelayMs, notes, rateLimit, sqlStatementCount, wiperPaths: boardData.wiperPaths.length }),
				technicalHints(h),
			),
		);
	},
});
