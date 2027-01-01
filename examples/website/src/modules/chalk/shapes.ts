import { Schema } from "effect";

// What visitors leave on the page: the browser sends it, the server validates it, and every browser reads it with the creature, the avatar, of
// whoever left it. Each tool has three strengths, from light to strong. "side" is a piece of chalk laid flat, "smudge" a wet finger and "drop" drops
// of water. A line is saved in pieces while it is drawn, each with the points of about half a second. The page consists of sheets, regions whose
// shape is the same on every screen. A note lies at x and y, thousandths of its sheet's width and height, and may lie far outside the sheet. All
// other lengths are in thousandths of the sheet's width: the points of a line count from its x and y, those of a wiper path from the sheet's top left
// corner.
export const SHEETS = [
	"ask-words",
	"ask-stage",
	"bugs-words",
	"bugs-stage",
	"flower-words",
	"flower-stage",
	"flower-end",
	"secret-words",
	"secret-stage",
	"tunnel-words",
	"tunnel-stage",
] as const;

export const COLOURS = ["yellow", "pink", "blue", "green", "orange", "white", "red", "lilac", "mint", "sea"] as const;
export const COATS = ["plain", "belly", "spots", "stripes", "dipped"] as const;
export const FACES = ["smile", "laugh", "shy", "grumpy", "wink", "cyclops", "glasses"] as const;
export const HATS = [
	"none",
	"party",
	"top",
	"leaf",
	"crown",
	"witch",
	"beanie",
	"mushroom",
	"flower",
	"cook",
	"propeller",
	"bow",
	"headphones",
	"halo",
] as const;
export const TEMPERAMENTS = ["calm", "bouncy", "loopy", "lazy", "jumpy"] as const;
export const WINGS = ["round", "butterfly", "dragonfly", "feather", "bat", "leaf"] as const;

export const DRAWING_TOOLS = ["chalk", "pencil", "side", "spray", "stars"] as const;
export const WIPING_TOOLS = ["wiper", "smudge", "drop"] as const;
export const STRENGTHS = [1, 2, 3] as const;

export const MAX_PIECES_PER_LINE = 400;
export const MAX_LINES_PER_SAVE = 40;
const MAX_POINTS_PER_PIECE_OR_PATH = 500;
const MAX_TEXT_LENGTH = 90;
const MAX_CREATURE_NAME_LENGTH = 14;

const Colour = Schema.Literals(COLOURS);
const Sheet = Schema.Literals(SHEETS);
const Strength = Schema.Literals(STRENGTHS);

export const CreatureLook = Schema.Struct({
	coat: Schema.Literals(COATS),
	colour: Colour,
	face: Schema.Literals(FACES),
	hat: Schema.Literals(HATS),
	name: Schema.Trim.check(Schema.isMinLength(1), Schema.isMaxLength(MAX_CREATURE_NAME_LENGTH)),
	temperament: Schema.Literals(TEMPERAMENTS),
	wings: Schema.Literals(WINGS),
});
export const PublicCreature = Schema.Struct({ ...CreatureLook.fields, id: Schema.Int });

const NotePosition = Schema.Int.check(Schema.isBetween({ maximum: 5000, minimum: -4000 }));
export const Placement = Schema.Struct({ colour: Colour, sheet: Sheet, x: NotePosition, y: NotePosition });
export const Brush = Schema.Struct({ strength: Strength, tool: Schema.Literals(DRAWING_TOOLS) });

const PointCoordinate = Schema.Int.check(Schema.isBetween({ maximum: 30_000, minimum: -30_000 }));
const Points = Schema.Array(Schema.Tuple([PointCoordinate, PointCoordinate])).check(Schema.isMaxLength(MAX_POINTS_PER_PIECE_OR_PATH));
export const Pieces = Schema.Array(Points).check(Schema.isMaxLength(MAX_PIECES_PER_LINE));

export const NewText = Schema.Struct({
	...Placement.fields,
	text: Schema.Trim.check(Schema.isMinLength(1), Schema.isMaxLength(MAX_TEXT_LENGTH)),
});

const NoteIdOrNullForNewLine = Schema.NullOr(Schema.Int);
export const LineUpdate = Schema.Struct({
	...Placement.fields,
	...Brush.fields,
	beganAt: Schema.DateTimeUtcFromString,
	done: Schema.Boolean,
	noteId: NoteIdOrNullForNewLine,
	piece: Points,
});
export const LineUpdates = Schema.Struct({ lines: Schema.Array(LineUpdate).check(Schema.isMaxLength(MAX_LINES_PER_SAVE)) });

const KeyToSaveLongerPathAgain = Schema.String.check(Schema.isMaxLength(40));
const WiperDiameter = Schema.Int.check(Schema.isBetween({ maximum: 400, minimum: 1 }));
export const WiperPath = Schema.Struct({
	beganAt: Schema.DateTimeUtcFromString,
	key: KeyToSaveLongerPathAgain,
	points: Points,
	sheet: Sheet,
	size: WiperDiameter,
	strength: Strength,
	tool: Schema.Literals(WIPING_TOOLS),
});
const MAX_NOTES_PER_SAVE = 200;
const MAX_WIPER_PATHS_PER_SAVE = 40;
export const WipeUpdate = Schema.Struct({
	wipedNoteIds: Schema.Array(Schema.Int).check(Schema.isMaxLength(MAX_NOTES_PER_SAVE)),
	wiperPaths: Schema.Array(WiperPath).check(Schema.isMaxLength(MAX_WIPER_PATHS_PER_SAVE)),
});

export const SavedWiperPath = Schema.Struct({ ...WiperPath.fields, creature: PublicCreature, savedAt: Schema.DateTimeUtcFromString });

// A note is a text or a drawn line. A line goes from "drawing" to "live". A text is "waiting", then "checking" from `checkedAt` while a background
// job looks for links and rude words, and then "live" or "refused". Everyone can read a live note, from `liveAt`. It becomes "wiped" when the wiper
// of any visitor has removed all its chalk, and otherwise "swept" after 15 minutes by another job, the janitor. `endedAt` is when it was refused,
// wiped or swept. The janitor removes a line piece by piece, oldest first, and `sweptPieces` counts those that are gone.
export const NoteStage = Schema.Literals(["drawing", "waiting", "checking", "live", "refused", "wiped", "swept"]);

const NullableTime = Schema.NullOr(Schema.DateTimeUtcFromString);

export const PublicNote = Schema.Struct({
	...Placement.fields,
	...Brush.fields,
	checkedAt: NullableTime,
	createdAt: Schema.DateTimeUtcFromString,
	creature: PublicCreature,
	endedAt: NullableTime,
	id: Schema.Int,
	liveAt: NullableTime,
	pieces: Schema.NullOr(Pieces),
	stage: NoteStage,
	text: Schema.NullOr(Schema.String),
});

const ServerTimeInEpochMs = Schema.Number;
const SqlStatementsSinceServerStart = Schema.Number;

export const LinesInProgress = Schema.Struct({
	answeredAtMs: ServerTimeInEpochMs,
	lines: Schema.Array(Schema.Struct({ noteId: Schema.Int, pieces: Pieces, sweptPieces: Schema.Int, updatedAt: Schema.DateTimeUtcFromString })),
	sqlStatementCount: SqlStatementsSinceServerStart,
});
