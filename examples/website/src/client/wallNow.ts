import * as AsyncResult from "effect/reactivity/AsyncResult";
import type { Rub } from "#client/rubsOn.ts";
import type { Chalk, Growing } from "#modules/chalk/shapes.ts";

type Note = typeof Chalk.Type;

export interface Heard {
	readonly growing: typeof Growing.Type | undefined;
	readonly rubs: { readonly answeredAt: number; readonly rubs: readonly Rub[]; readonly statements: number } | undefined;
	readonly shown: { readonly answeredAt: number; readonly notes: readonly Note[]; readonly statements: number } | undefined;
}

export function heard({ growing, rubs, shown }: { readonly [K in keyof Heard]: AsyncResult.AsyncResult<Heard[K], unknown> }): Heard {
	return {
		growing: AsyncResult.getOrElse(growing, () => undefined),
		rubs: AsyncResult.getOrElse(rubs, () => undefined),
		shown: AsyncResult.getOrElse(shown, () => undefined),
	};
}

export function wallNow({ growing, shown }: Pick<Heard, "growing" | "shown">): readonly Note[] {
	const lines = new Map(growing?.lines.map(({ noteId, strokes }) => [noteId, strokes]));
	return (shown?.notes ?? []).map((note) => {
		const line = note.stage === "drawing" ? lines.get(note.id) : undefined;
		return line === undefined ? note : { ...note, strokes: line };
	});
}

// A line that this window still draws stays with the easel, which follows the chalk. The saved one lags behind and takes over once it is finished.
export function ownLines(notes: readonly Note[], made: readonly number[]) {
	const own = notes.filter(({ id }) => made.includes(id));
	return {
		arrived: own.filter(({ stage }) => stage !== "drawing").map(({ id }) => id),
		others: notes.filter((note) => note.stage !== "drawing" || !own.includes(note)),
	};
}

// When the server took in the newest save of these answers, and how long it was until it sent them out.
export function newestSave({ growing, rubs, shown }: Heard) {
	const lines = growing?.lines.map(({ updatedAt }) => ({ at: updatedAt.epochMilliseconds, sent: growing.answeredAt })) ?? [];
	const texts = shown?.notes.flatMap(({ createdAt, liveAt, text }) =>
		text === null || liveAt === null ? [] : [{ at: createdAt.epochMilliseconds, sent: shown.answeredAt }],
	);
	const wipes = rubs?.rubs.map(({ rubbedAt }) => ({ at: rubbedAt.epochMilliseconds, sent: rubs.answeredAt })) ?? [];
	return [...lines, ...wipes, ...(texts ?? [])].reduce((one, other) => (other.at > one.at ? other : one), { at: 0, sent: 0 });
}
