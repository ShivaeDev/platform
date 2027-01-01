import { DateTime, Schema, Stream } from "effect";
import { Command, Mount, Subscription, UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { send } from "@shivaedev/client/ui/send.ts";
import type { ContractClient } from "@shivaedev/contract/makeClient.ts";
import { applyTouch, DrawingState, NOTHING_DRAWN } from "#client/DrawingState.ts";
import { PIECE_DURATION_MS } from "#client/lineAnimation.ts";
import { messageAfter } from "#client/messageAfter.ts";
import { applyLinesSaved, dropRefusedLines, endLinesAtLastSentPiece, nextLineSave } from "#client/nextLineSave.ts";
import { noteEditor } from "#client/noteEditor.ts";
import { OwnWiperPaths } from "#client/OwnWiperPath.ts";
import { marksFromOwnLines } from "#client/painting/marks.ts";
import { paintChalk } from "#client/painting/paintChalk.ts";
import { isDrawingTool, ToolInHand } from "#client/tools/toolbox.ts";
import { trackChalkPointer } from "#client/trackChalkPointer.ts";
import type { Visitor } from "#generated/modules/chalk/Visitor.ts";
import { type LineUpdate, SHEETS, type WIPING_TOOLS } from "#modules/chalk/shapes.ts";

const MAX_TIME_BEFORE_DOT = "3 seconds";

// `NotesMade` tells the page which notes are the visitor's own. A drawn line is a note too, and it is announced twice: first by the time at which it
// began, in milliseconds, and after its first save by the id that the server gave it. `SliceSpent` tells how many slices are left in the visitor's
// bucket, which is their rate limit: it holds tokens of 8 slices, and every save costs one slice.
const Events = UiSchema.TaggedEnum({ NotesMade: { noteKeys: Schema.Array(Schema.Number) }, SliceSpent: { slicesLeft: Schema.Int } });
const Message = UiSchema.TaggedEnum({
	ChalkTouched: { touch: Schema.Any },
	LinesRefused: {},
	LinesSaved: { noteIds: Schema.Array(Schema.Int), slicesLeft: Schema.Int },
	NoteEditorClosed: {},
	PieceDurationPassed: {},
	TextSaved: { id: Schema.Int, slicesLeft: Schema.Int },
	TimeToDotPassed: {},
});

function erasesChalk(tool: (typeof WIPING_TOOLS)[number]) {
	return tool !== "drop";
}

// Lets the visitor draw on one sheet, a region of the page, or tap it to write. A line shows at once on the canvas here and is saved in pieces, each
// with the points of half a second, until the board that everybody reads shows it. The visitor's wiper and wet finger erase such a line here too;
// water drops only lie on top of chalk. For three seconds after a line, a tap close to it is the dot of an i. An empty bucket (`isBucketEmpty`) ends
// every line at the last piece that was sent.
export function drawingLayer(visitor: ContractClient<typeof Visitor>) {
	const NoteEditor = noteEditor(visitor);
	function saveLines(lines: readonly (typeof LineUpdate.Type)[]) {
		return send(visitor.drawLines, { lines }).pipe(
			Command.match({ onFailure: () => Message.LinesRefused(), onSuccess: (saved) => Message.LinesSaved(saved) }),
		);
	}
	return Html.component({
		events: Events,
		message: Message,
		model: DrawingState,
		name: "DrawingLayer",
		props: Schema.Struct({
			finishedOwnNoteIds: Schema.Array(Schema.Int),
			hand: ToolInHand,
			isBucketEmpty: Schema.Boolean,
			ownWiperPaths: OwnWiperPaths,
			serverClockOffsetMs: Schema.Number,
			sheet: Schema.Literals(SHEETS),
		}),
	}).make({
		init: () => NOTHING_DRAWN,
		subscriptions: ({ model }) => [
			model.canDotLastLine && Subscription.make(`time-to-dot-${model.lineCount}`, messageAfter(MAX_TIME_BEFORE_DOT, Message.TimeToDotPassed())),
			model.lines.some(({ isLastPieceSaved }) => !isLastPieceSaved)
				&& Subscription.make("piece-duration", Stream.tick(PIECE_DURATION_MS).pipe(Stream.as(Message.PieceDurationPassed()))),
		],
		update: {
			ChalkTouched: ($, { touch }) => {
				const { hand, isBucketEmpty, serverClockOffsetMs, sheet } = $.props;
				const { colour, strength, tool } = hand;
				if (!isDrawingTool(tool)) {
					return $.model;
				}
				const at = DateTime.add(touch.at, { milliseconds: serverClockOffsetMs });
				const drawing = applyTouch($.model, { colour, isBucketEmpty, sheet, strength, tool }, { ...touch, at });
				if (isBucketEmpty) {
					return drawing;
				}
				if (touch.phase === "down") {
					return $.set(drawing).emit(Events.NotesMade({ noteKeys: [at.epochMilliseconds] }));
				}
				const save = touch.phase === "up" ? nextLineSave(drawing) : undefined;
				return save === undefined ? drawing : $.set({ ...drawing, piecesBeingSaved: save.piecesBeingSaved }).run(saveLines(save.lines));
			},
			LinesRefused: ($) => $.set(dropRefusedLines($.model)),
			LinesSaved: ($, { noteIds, slicesLeft }) => {
				const drawing = applyLinesSaved($.model, noteIds, $.props.finishedOwnNoteIds);
				const updated = $.set(slicesLeft === 0 ? endLinesAtLastSentPiece(drawing) : drawing).emit(Events.SliceSpent({ slicesLeft }));
				const newNoteIds = noteIds.filter((id) => !$.model.lines.some((line) => line.noteId === id));
				return newNoteIds.length === 0 ? updated : updated.emit(Events.NotesMade({ noteKeys: newNoteIds }));
			},
			NoteEditorClosed: ($) => $.evolve({ noteEditorPlacement: null }),
			PieceDurationPassed: ($) => {
				if ($.props.isBucketEmpty) {
					return endLinesAtLastSentPiece($.model);
				}
				const save = nextLineSave($.model);
				return save === undefined ? $.model : $.evolve({ piecesBeingSaved: save.piecesBeingSaved }).run(saveLines(save.lines));
			},
			TextSaved: ($, { id, slicesLeft }) =>
				$.evolve({ noteEditorPlacement: null })
					.emit(Events.NotesMade({ noteKeys: [id] }))
					.emit(Events.SliceSpent({ slicesLeft })),
			TimeToDotPassed: ($) => $.evolve({ canDotLastLine: false }),
		},
		view: (h, { lines, noteEditorPlacement }) => {
			const { hand, ownWiperPaths, finishedOwnNoteIds, sheet } = h.props;
			const linesNotYetOnBoard = lines.filter(({ noteId }) => noteId === null || !finishedOwnNoteIds.includes(noteId));
			const linesToPaint = linesNotYetOnBoard.filter(({ points }) => points.length > 1);
			const erasingPaths = linesToPaint.length === 0 ? [] : ownWiperPaths.filter((path) => path.sheet === sheet && erasesChalk(path.tool));
			const marks = marksFromOwnLines(linesToPaint, erasingPaths);
			return h.div.class("drawing-layer").children(
				isDrawingTool(hand.tool) && h.span.key("pointer").onMount(trackChalkPointer().pipe(Mount.map((touch) => Message.ChalkTouched({ touch })))),
				h.canvas.key("lines").class("line-canvas").attr("aria-hidden", "true").onMount(paintChalk({ marks })),
				noteEditorPlacement !== null
					&& NoteEditor(h, {
						key: `${noteEditorPlacement.x} ${noteEditorPlacement.y}`,
						onEmit: { Closed: () => Message.NoteEditorClosed(), TextSaved: ({ id, slicesLeft }) => Message.TextSaved({ id, slicesLeft }) },
						props: noteEditorPlacement,
					}),
			);
		},
	});
}
