import { type DateTime, Schema } from "effect";
import { Chalk, Growing, Rubbed } from "#modules/chalk/shapes.ts";

type Note = typeof Chalk.Type;

export type Kept = Note & { readonly swept?: number };

const Answer = Schema.Struct({ answeredAt: Schema.Number, savedAt: Schema.Number, statements: Schema.Number });
type Answer = typeof Answer.Type;

export const Heard = Schema.toType(
	Schema.Struct({
		answers: Schema.Array(Answer),
		isWhole: Schema.Boolean,
		lines: Growing.fields.lines,
		notes: Schema.Array(Chalk),
		rubs: Schema.Array(Rubbed),
	}),
);
export type Heard = typeof Heard.Type;

export function answerOf({ answeredAt, statements }: Pick<Answer, "answeredAt" | "statements">, saves: readonly DateTime.Utc[]): Answer {
	return { answeredAt, savedAt: Math.max(0, ...saves.map(({ epochMilliseconds }) => epochMilliseconds)), statements };
}

export function wallNow({ lines, notes }: Pick<Heard, "lines" | "notes">): readonly Kept[] {
	const known = new Map(lines.map((line) => [line.noteId, line]));
	return notes.map((note) => {
		const line = known.get(note.id);
		return line === undefined ? note : { ...note, strokes: note.stage === "drawing" ? line.strokes : note.strokes, swept: line.swept };
	});
}

export function isNewSince(newest: number | null) {
	return ({ id }: Pick<Note, "id">) => newest !== null && id > newest;
}

// What this window made: the moment at which it began a line, which it knows before the server answers, and the id once it does.
export function isOwn(made: readonly number[]) {
	return ({ createdAt, id }: Pick<Note, "createdAt" | "id">) => made.includes(id) || made.includes(createdAt.epochMilliseconds);
}

// A line that this window still draws stays with the easel, which follows the chalk. The saved one lags behind and takes over once it is finished.
export function ownLines(notes: readonly Kept[], made: readonly number[]) {
	const own = notes.filter(isOwn(made));
	return {
		arrived: own.filter(({ stage }) => stage !== "drawing").map(({ id }) => id),
		others: notes.filter((note) => note.stage !== "drawing" || !own.includes(note)),
	};
}

export function newestSave({ answers }: Heard) {
	return answers.reduce((one, { answeredAt, savedAt }) => (savedAt > one.at ? { at: savedAt, sent: answeredAt } : one), { at: 0, sent: 0 });
}
