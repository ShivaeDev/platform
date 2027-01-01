import { DateTime, Schema, Stream } from "effect";
import { Command, Mount, Subscription, UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { send } from "@shivaedev/client/ui/send.ts";
import type { ContractClient } from "@shivaedev/contract/makeClient.ts";
import { applyTouch, DrawingState, NOTHING_DRAWN } from "#client/DrawingState.ts";
import { PIECE_DURATION_MS } from "#client/lineAnimation.ts";
import { messageAfter } from "#client/messageAfter.ts";
import { noteEditor } from "#client/noteEditor.ts";
import { OwnWiperPaths } from "#client/OwnWiperPath.ts";
import { marksFromOwnLines } from "#client/painting/marks.ts";
import { paintChalk } from "#client/painting/paintChalk.ts";
import { applyLinesSaved, dropPointsTheServerRefuses, dropRefusedLines, takeUnsavedPieces } from "#client/takeUnsavedPieces.ts";
import { isDrawingTool, ToolInHand } from "#client/tools/toolbox.ts";
import { trackChalkPointer } from "#client/trackChalkPointer.ts";
import type { Visitor } from "#generated/modules/chalk/Visitor.ts";
import { type LineUpdate, SHEETS } from "#modules/chalk/shapes.ts";

const MAX_TIME_BEFORE_DOT = "3 seconds";

// `NotesMade` tells the page which notes, texts and drawn lines, are the visitor's own. A line is announced twice: when it begins, by that time in
// milliseconds because it has no id yet, and by its id once it is saved. Such a time is far larger than any id, so the two cannot be mixed up.
// `SavesLeftChanged` tells what remains of the visitor's rate limit.
const Events = UiSchema.TaggedEnum({ NotesMade: { noteKeys: Schema.Array(Schema.Number) }, SavesLeftChanged: { savesLeft: Schema.Int } });
const Message = UiSchema.TaggedEnum({
	ChalkTouched: { touch: Schema.Any },
	LinesRefused: {},
	LinesSaved: { noteIds: Schema.Array(Schema.Int), savesLeft: Schema.Int },
	NoteEditorClosed: {},
	PieceDurationPassed: {},
	TextSaved: { id: Schema.Int, savesLeft: Schema.Int },
	TimeToDotPassed: {},
});

// Lets the visitor draw on one sheet, a region of the page, or tap it to write. A line shows at once on the canvas here and is saved in pieces, each
// with the points of half a second, until the board that everybody reads shows it. The visitor's wiper and wet finger erase such a line here too;
// water drops only lie on top of chalk. A tap opens the form to write, but for three seconds after a line a tap close to it is the dot of an i. A
// used up rate limit ends every line at the last piece that was sent.
export function drawingLayer(visitor: ContractClient<typeof Visitor>) {
	const renderNoteEditor = noteEditor(visitor);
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
			hand: ToolInHand,
			isRateLimitUsedUp: Schema.Boolean,
			ownNoteIdsOnBoard: Schema.Array(Schema.Int),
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
				const { hand, isRateLimitUsedUp, serverClockOffsetMs, sheet } = $.props;
				const { colour, strength, tool } = hand;
				if (!isDrawingTool(tool)) {
					return $.model;
				}
				const at = DateTime.add(touch.at, { milliseconds: serverClockOffsetMs });
				const drawing = applyTouch($.model, { colour, isRateLimitUsedUp, sheet, strength, tool }, { ...touch, at });
				if (isRateLimitUsedUp) {
					return drawing;
				}
				if (touch.phase === "down") {
					return $.set(drawing).emit(Events.NotesMade({ noteKeys: [at.epochMilliseconds] }));
				}
				const save = touch.phase === "up" ? takeUnsavedPieces(drawing) : undefined;
				return save === undefined ? drawing : $.set(save.drawing).run(saveLines(save.lines));
			},
			LinesRefused: ($) => $.set(dropRefusedLines($.model)),
			LinesSaved: ($, { noteIds, savesLeft }) => {
				const drawing = applyLinesSaved($.model, noteIds, $.props.ownNoteIdsOnBoard);
				return $.set(savesLeft === 0 ? dropPointsTheServerRefuses(drawing) : drawing).emit(
					Events.NotesMade({ noteKeys: noteIds }),
					Events.SavesLeftChanged({ savesLeft }),
				);
			},
			NoteEditorClosed: ($) => $.evolve({ noteEditorPlacement: null }),
			PieceDurationPassed: ($) => {
				if ($.props.isRateLimitUsedUp) {
					return dropPointsTheServerRefuses($.model);
				}
				const save = takeUnsavedPieces($.model);
				return save === undefined ? $.model : $.set(save.drawing).run(saveLines(save.lines));
			},
			TextSaved: ($, { id, savesLeft }) =>
				$.evolve({ noteEditorPlacement: null }).emit(Events.NotesMade({ noteKeys: [id] }), Events.SavesLeftChanged({ savesLeft })),
			TimeToDotPassed: ($) => $.evolve({ canDotLastLine: false }),
		},
		view: (h, { lines, noteEditorPlacement }) => {
			const { hand, ownWiperPaths, ownNoteIdsOnBoard, sheet } = h.props;
			const linesNotYetOnBoard = lines.filter(({ noteId }) => noteId === null || !ownNoteIdsOnBoard.includes(noteId));
			const linesToPaint = linesNotYetOnBoard.filter(({ points }) => points.length > 1);
			const erasingPaths = ownWiperPaths.filter((path) => path.sheet === sheet && path.tool !== "drop");
			const marks = marksFromOwnLines(linesToPaint, erasingPaths);
			return h.div
				.class("drawing-layer")
				.children(
					isDrawingTool(hand.tool) && h.span.key("pointer").onMount(trackChalkPointer().pipe(Mount.map((touch) => Message.ChalkTouched({ touch })))),
					h.canvas.key("lines").class("line-canvas").attr("aria-hidden", "true").onMount(paintChalk({ marks })),
					noteEditorPlacement !== null
						&& renderNoteEditor(h, noteEditorPlacement, { onClose: Message.NoteEditorClosed(), onSaved: (saved) => Message.TextSaved(saved) }),
				);
		},
	});
}
