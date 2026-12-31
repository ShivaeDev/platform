import { Schema } from "effect";

export const PARTS = ["hero", "live", "forms", "jobs", "accounts"] as const;
export const COLOURS = ["yellow", "pink", "blue", "green"] as const;
export const HATS = ["none", "party", "top", "leaf"] as const;

export const CHALKS = ["yellow", "pink", "blue", "green", "orange", "white"] as const;

// Places are thousandths of the part of the page that they are next to, so chalk keeps its place on a phone. The margins lie outside of it.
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

// Which letters of a text, or which points of a drawing, somebody has wiped away. The last one is where the wiper was last.
export const Gone = Schema.Array(Schema.Int);

export const Rub = Schema.Struct({ gone: Gone.check(Schema.isMaxLength(5000)), id: Schema.Int });

const Moment = Schema.NullOr(Schema.DateTimeUtcFromString);

export const Chalk = Schema.Struct({
	...Spot.fields,
	by: Face,
	checkedAt: Moment,
	createdAt: Schema.DateTimeUtcFromString,
	endedAt: Moment,
	gone: Gone,
	id: Schema.Int,
	liveAt: Moment,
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
