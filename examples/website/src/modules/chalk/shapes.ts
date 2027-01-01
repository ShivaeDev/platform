import { Schema } from "effect";

export const PARTS = [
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
export const MANNERS = ["calm", "bouncy", "loopy", "lazy", "jumpy"] as const;
export const WINGS = ["round", "butterfly", "dragonfly", "feather", "bat", "leaf"] as const;

export const CHALKS = ["chalk", "pencil", "side", "spray", "stars"] as const;
export const WIPERS = ["wiper", "smudge", "drop"] as const;
export const STRENGTHS = [1, 2, 3] as const;
const Strength = Schema.Literals(STRENGTHS);

// Places are thousandths of a sheet of the page. A sheet looks the same on every screen, so chalk stays on what it was drawn on.
const Place = Schema.Int.check(Schema.isBetween({ maximum: 5000, minimum: -4000 }));
const Offset = Schema.Int.check(Schema.isBetween({ maximum: 30_000, minimum: -30_000 }));

export const MOST_PIECES = 400;
const Piece = Schema.Array(Schema.Tuple([Offset, Offset])).check(Schema.isMaxLength(500));
export const Strokes = Schema.Array(Piece).check(Schema.isMaxLength(MOST_PIECES));
const Words = Schema.Trim.check(Schema.isMinLength(1), Schema.isMaxLength(90));
export const Look = Schema.Struct({
	coat: Schema.Literals(COATS),
	colour: Schema.Literals(COLOURS),
	face: Schema.Literals(FACES),
	hat: Schema.Literals(HATS),
	manner: Schema.Literals(MANNERS),
	name: Schema.Trim.check(Schema.isMinLength(1), Schema.isMaxLength(14)),
	wings: Schema.Literals(WINGS),
});
export const Spot = Schema.Struct({ colour: Schema.Literals(COLOURS), part: Schema.Literals(PARTS), x: Place, y: Place });

export const Stroke = Schema.Struct({ strength: Strength, tool: Schema.Literals(CHALKS) });

export const Written = Schema.Struct({ ...Spot.fields, text: Words });
export const Drawn = Schema.Struct({
	...Spot.fields,
	...Stroke.fields,
	beganAt: Schema.DateTimeUtcFromString,
	done: Schema.Boolean,
	id: Schema.NullOr(Schema.Int),
	piece: Piece,
});

export const MOST_LINES = 40;
export const DrawnLines = Schema.Struct({ lines: Schema.Array(Drawn).check(Schema.isMaxLength(MOST_LINES)) });

export const Stage = Schema.Literals(["drawing", "waiting", "checking", "live", "refused", "wiped", "swept"]);

export const Face = Schema.Struct({ ...Look.fields, id: Schema.Int });

// One pass of a wiper, a wet finger or drops over a sheet, in thousandths of the sheet's width. It changes the chalk that lay there when it began.
export const Rub = Schema.Struct({
	beganAt: Schema.DateTimeUtcFromString,
	key: Schema.String.check(Schema.isMaxLength(40)),
	part: Schema.Literals(PARTS),
	points: Piece,
	size: Schema.Int.check(Schema.isBetween({ maximum: 400, minimum: 1 })),
	strength: Strength,
	tool: Schema.Literals(WIPERS),
});

const Moment = Schema.NullOr(Schema.DateTimeUtcFromString);

export const Chalk = Schema.Struct({
	...Spot.fields,
	...Stroke.fields,
	by: Face,
	checkedAt: Moment,
	createdAt: Schema.DateTimeUtcFromString,
	endedAt: Moment,
	id: Schema.Int,
	liveAt: Moment,
	stage: Stage,
	strokes: Schema.NullOr(Strokes),
	text: Schema.NullOr(Schema.String),
});

export const Rubbed = Schema.Struct({ ...Rub.fields, by: Face, rubbedAt: Schema.DateTimeUtcFromString });

export const Growing = Schema.Struct({
	answeredAt: Schema.Number,
	lines: Schema.Array(Schema.Struct({ noteId: Schema.Int, strokes: Strokes, swept: Schema.Int, updatedAt: Schema.DateTimeUtcFromString })),
	statements: Schema.Number,
});
