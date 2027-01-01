import { Schema } from "effect";
import { UiSchema } from "effect/ui";
import { ReplayFrame } from "#client/dayReplay.ts";
import { AppOrder } from "#client/scenes/AppOrder.ts";
import { ToolInHand } from "#client/tools/toolbox.ts";
import type { WiperTouch } from "#client/trackWiperPointer.ts";

const Touch = Schema.declare((value): value is WiperTouch => typeof value === "object");

// Everything that can happen on the page; `page.ts` says what each message changes. The visitor puts together an app to ask for (`order`) and plants
// a flower by drawing it, which opens the secret: the live part of the page, where everybody draws on one chalkboard. Each save on it, the flower's
// too, counts against the visitor's rate limit, and `savesLeft` is what remains of it. By its `noteKeys` a window recognises the notes, lines and texts,
// that it made: the time at which it began a line, and the id that the server gives each note later. `PressedWipe` has the id of the note to remove.
// The wiper, an eraser, the wet finger and the water drops all send `WiperMoved`, with an undefined `touch` once they are lifted. Their strokes, the
// wiper paths, are saved at each `WiperPathsSaveDue`. `BoardDataChanged` says that the server sent new notes or wiper paths. `browserTime` is in
// milliseconds since 1970.
export const PageMessage = UiSchema.TaggedEnum({
	AppOrdered: { order: AppOrder },
	BoardDataChanged: {},
	ChalkTaken: {},
	ClockRead: { browserTime: Schema.Number },
	FlowerPlanted: { savesLeft: Schema.Int },
	NotesMade: { noteKeys: Schema.Array(Schema.Number) },
	PageOpened: { browserTime: Schema.Number },
	PressedReplay: {},
	PressedSecretHint: {},
	PressedWipe: { id: Schema.Int },
	ReplayAdvanced: { frame: ReplayFrame },
	ReplayEnded: {},
	SavesLeftChanged: { savesLeft: Schema.Int },
	SavingPossibleAgain: {},
	SecretOpened: {},
	SecretVisibilityChanged: { isVisible: Schema.Boolean },
	SessionChanged: {},
	ToolChanged: { hand: ToolInHand },
	WiperMoved: { touch: Schema.UndefinedOr(Touch) },
	WiperPathsSaveDue: {},
});
