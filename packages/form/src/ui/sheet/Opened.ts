import { Schema } from "effect";
import { Values } from "#ui/schema/Plan.ts";
import { Sheet } from "#ui/sheet/Line.ts";

const Answers = Schema.Struct({
	decimal: Schema.optionalKey(Schema.Literals([",", "."])),
	first: Schema.optionalKey(Schema.Literals(["day", "month"])),
	swapped: Schema.optionalKey(Schema.Boolean),
});
const Wrong = Schema.Record(Schema.String, Schema.String);
const Option = Schema.Tuple([Schema.Number, Schema.String]);
const Pick = Schema.Struct({ name: Schema.String, options: Schema.Array(Option), path: Schema.String, place: Schema.Number });

export const Told = Schema.Struct({
	answers: Answers,
	head: Schema.Number,
	isKnown: Schema.Boolean,
	leavesOut: Schema.Boolean,
	places: Schema.Record(Schema.String, Schema.Number),
	refused: Schema.Record(Schema.String, Wrong),
	sheet: Schema.Number,
});
export type Told = typeof Told.Type;

// One thing that changes how the file is read. Without any the app itself has changed, such as the teams that a line can name.
export const Said = Schema.Union([
	Schema.Struct({ answers: Answers }),
	Schema.Struct({ head: Schema.Number }),
	Schema.Struct({ leavesOut: Schema.Literal(true) }),
	Schema.Struct({ path: Schema.String, place: Schema.Number }),
	Schema.Struct({ refused: Wrong }),
	Schema.Struct({ sheet: Schema.Number }),
	Schema.Struct({}),
]);
export type Said = typeof Said.Type;

// A file as the form shows it. A person has to find the columns that are `asked`, and `problem` says why its rows can't be sent yet.
export const Opened = Schema.Struct({
	asked: Schema.Array(Pick),
	broken: Schema.Array(Schema.Number),
	example: Schema.NullOr(Schema.Struct({ facts: Schema.Array(Schema.Tuple([Schema.String, Schema.String])), line: Schema.Number })),
	file: Schema.String,
	from: Schema.Array(Schema.Number),
	headings: Schema.Array(Option),
	isLost: Schema.Boolean,
	isRead: Schema.Boolean,
	notes: Schema.Array(Schema.String),
	others: Schema.Array(Pick),
	problem: Schema.UndefinedOr(Schema.String),
	questions: Schema.Array(Schema.Struct({ name: Schema.String, picks: Schema.Array(Schema.Struct({ answers: Answers, words: Schema.String })) })),
	repairs: Schema.Array(Schema.Struct({ column: Schema.String, where: Schema.String, words: Schema.String })),
	rows: Schema.Array(Values),
	sheets: Schema.Array(Sheet),
	told: Told,
});
export type Opened = typeof Opened.Type;
