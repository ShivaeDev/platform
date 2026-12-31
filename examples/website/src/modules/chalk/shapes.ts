import { Schema } from "effect";

export const PARTS = ["hero", "live", "forms", "jobs", "accounts"] as const;
export const COLOURS = ["yellow", "pink", "blue", "green"] as const;
export const HATS = ["none", "party", "top", "leaf"] as const;

// Places are thousandths of the part of the page that they are in, so chalk keeps its place on a phone.
const Place = Schema.Int.check(Schema.isBetween({ maximum: 1000, minimum: 0 }));
const Offset = Schema.Int.check(Schema.isBetween({ maximum: 1000, minimum: -1000 }));
const Stroke = Schema.Array(Schema.Tuple([Offset, Offset])).check(Schema.isMinLength(2), Schema.isMaxLength(300));

export const Strokes = Schema.Array(Stroke).check(Schema.isMinLength(1), Schema.isMaxLength(12));
export const Words = Schema.Trim.check(Schema.isMinLength(1), Schema.isMaxLength(90));
export const Look = Schema.Struct({
	colour: Schema.Literals(COLOURS),
	hat: Schema.Literals(HATS),
	name: Schema.Trim.check(Schema.isMinLength(1), Schema.isMaxLength(14)),
});
export const Spot = Schema.Struct({ part: Schema.Literals(PARTS), x: Place, y: Place });

export const Stage = Schema.Literals(["waiting", "checking", "live", "refused", "wiped", "swept"]);

export const Face = Schema.Struct({ ...Look.fields, id: Schema.Int });

// A note as everybody sees it. Its words and strokes are there only once the check has let them through.
export const Chalk = Schema.Struct({
	...Spot.fields,
	by: Face,
	createdAt: Schema.DateTimeUtcFromString,
	endedAt: Schema.NullOr(Schema.DateTimeUtcFromString),
	id: Schema.Int,
	stage: Stage,
	strokes: Schema.NullOr(Strokes),
	text: Schema.NullOr(Schema.String),
	wiper: Schema.NullOr(Face),
});
