import { Schema } from "effect";

export const TOLD = ["hero", "live", "forms", "jobs", "accounts"] as const;
export const PARTS = [...TOLD, "diagram"] as const;
export const COLOURS = ["yellow", "pink", "blue", "green"] as const;
export const HATS = ["none", "party", "top", "leaf"] as const;

export const CHALKS = ["yellow", "pink", "blue", "green", "orange", "white"] as const;

// Places are thousandths of a sheet of the page. A sheet looks the same on every screen, so chalk stays on what it was drawn on.
const Place = Schema.Int.check(Schema.isBetween({ maximum: 5000, minimum: -4000 }));
const Offset = Schema.Int.check(Schema.isBetween({ maximum: 30_000, minimum: -30_000 }));

export const MOST_PIECES = 400;
const Piece = Schema.Array(Schema.Tuple([Offset, Offset])).check(Schema.isMaxLength(500));
export const Strokes = Schema.Array(Piece).check(Schema.isMaxLength(MOST_PIECES));
const Words = Schema.Trim.check(Schema.isMinLength(1), Schema.isMaxLength(90));
export const Look = Schema.Struct({
	colour: Schema.Literals(COLOURS),
	hat: Schema.Literals(HATS),
	name: Schema.Trim.check(Schema.isMinLength(1), Schema.isMaxLength(14)),
});
export const Spot = Schema.Struct({ colour: Schema.Literals(CHALKS), part: Schema.Literals(PARTS), x: Place, y: Place });

export const Written = Schema.Struct({ ...Spot.fields, text: Words });
export const Drawn = Schema.Struct({ ...Spot.fields, done: Schema.Boolean, id: Schema.NullOr(Schema.Int), piece: Piece });

export const Stage = Schema.Literals(["drawing", "waiting", "checking", "live", "refused", "wiped", "swept"]);

export const Face = Schema.Struct({ ...Look.fields, id: Schema.Int });

export const MOST_RUBS = 300;
// One pass of the wiper over a note, in the note's own units: thousandths of its part for a drawing, hundredths of an em for a text.
const Pass = { key: Schema.String.check(Schema.isMaxLength(40)), points: Schema.Array(Schema.Tuple([Offset, Offset])), size: Schema.Int };
export const Rubs = Schema.Array(Schema.Struct(Pass));
export const Rub = Schema.Struct({ ...Pass, gone: Schema.Boolean, id: Schema.Int, points: Piece });

const Moment = Schema.NullOr(Schema.DateTimeUtcFromString);

export const Chalk = Schema.Struct({
	...Spot.fields,
	by: Face,
	checkedAt: Moment,
	createdAt: Schema.DateTimeUtcFromString,
	endedAt: Moment,
	id: Schema.Int,
	liveAt: Moment,
	rubs: Rubs,
	stage: Stage,
	strokes: Schema.NullOr(Strokes),
	text: Schema.NullOr(Schema.String),
	wipedAt: Moment,
	wiper: Schema.NullOr(Face),
});

export const Growing = Schema.Struct({
	answeredAt: Schema.Number,
	lines: Schema.Array(Schema.Struct({ noteId: Schema.Int, strokes: Strokes, updatedAt: Schema.DateTimeUtcFromString })),
	statements: Schema.Number,
});
