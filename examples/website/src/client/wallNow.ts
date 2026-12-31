import type { DateTime } from "effect";
import type { Chalk, Growing, Rubbed } from "#modules/chalk/shapes.ts";

type Note = typeof Chalk.Type;

interface Answer {
	readonly answeredAt: number;
	readonly savedAt: number;
	readonly statements: number;
}

export interface Heard {
	readonly answers: readonly Answer[];
	readonly isWhole: boolean;
	readonly lines: (typeof Growing.Type)["lines"];
	readonly notes: readonly Note[];
	readonly rubs: readonly (typeof Rubbed.Type)[];
}

export function answerOf({ answeredAt, statements }: Pick<Answer, "answeredAt" | "statements">, saves: readonly DateTime.Utc[]): Answer {
	return { answeredAt, savedAt: Math.max(0, ...saves.map(({ epochMilliseconds }) => epochMilliseconds)), statements };
}

export function wallNow({ lines, notes }: Pick<Heard, "lines" | "notes">): readonly Note[] {
	const growing = new Map(lines.map(({ noteId, strokes }) => [noteId, strokes]));
	return notes.map((note) => {
		const line = note.stage === "drawing" ? growing.get(note.id) : undefined;
		return line === undefined ? note : { ...note, strokes: line };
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
export function ownLines(notes: readonly Note[], made: readonly number[]) {
	const own = notes.filter(isOwn(made));
	return {
		arrived: own.filter(({ stage }) => stage !== "drawing").map(({ id }) => id),
		others: notes.filter((note) => note.stage !== "drawing" || !own.includes(note)),
	};
}

export function newestSave({ answers }: Heard) {
	return answers.reduce((one, { answeredAt, savedAt }) => (savedAt > one.at ? { at: savedAt, sent: answeredAt } : one), { at: 0, sent: 0 });
}
