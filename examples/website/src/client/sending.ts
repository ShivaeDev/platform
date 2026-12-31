import { thinned, toPath } from "#client/distance.ts";
import { placeOnSheet } from "#client/placeOnSheet.ts";
import type { RubsOn } from "#client/rubsOn.ts";
import type { Pass } from "#client/wiping.ts";
import type { Chalk, Rub as Saved } from "#modules/chalk/shapes.ts";

const RUBS_TO_NOTHING = 4;
const SLACK = 3;

function unsentOverChalk(passes: readonly Pass[], rubs: RubsOn) {
	const over = new Set([...rubs.values()].flat().map(({ key }) => key));
	return new Set(passes.filter(({ key, points, sent }) => points.length > sent.count && over.has(key)).map(({ key }) => key));
}

export function hasUnsent(passes: readonly Pass[], rubs: RubsOn) {
	return unsentOverChalk(passes, rubs).size > 0;
}

// What the server has stays as it is, so that a line that somebody watches only grows at its end.
export function sending(passes: readonly Pass[], rubs: RubsOn): readonly Pass[] {
	const waiting = unsentOverChalk(passes, rubs);
	return passes.map((pass) => {
		const { key, points, sent } = pass;
		if (!waiting.has(key)) {
			return pass;
		}
		const more = thinned(points.slice(Math.max(0, sent.count - 1)), SLACK);
		return { ...pass, sent: { count: points.length, points: [...sent.points, ...more.slice(Math.min(1, sent.count))] } };
	});
}

export function rubsToSave(before: readonly Pass[], after: readonly Pass[]): readonly (typeof Saved.Type)[] {
	return after
		.filter((pass, index) => pass !== before[index])
		.map(({ beganAt, key, part, sent, size }) => ({ beganAt, key, part, points: sent.points, size }));
}

function marksOf(note: typeof Chalk.Type, passes: readonly Pass[]) {
	const { x, y } = placeOnSheet(note);
	return (
		note.strokes?.flat().map(([toX, toY]) => [x + toX, y + toY] as const) ?? passes.find(({ letters }) => letters.has(note.id))?.letters.get(note.id)
	);
}

// The chalk of which hardly anything is left, once each part of it was rubbed often enough by anybody.
export function goneUnder(notes: readonly (typeof Chalk.Type)[], passes: readonly Pass[], rubs: RubsOn): readonly number[] {
	const own = new Set(passes.map(({ key }) => key));
	return notes
		.filter((note) => {
			const over = rubs.get(note.id) ?? [];
			return (
				note.stage === "live"
				&& over.some(({ key }) => own.has(key))
				&& marksOf(note, passes)?.every((mark) => over.filter(({ points, size }) => toPath(mark, points) < size / 2).length >= RUBS_TO_NOTHING)
			);
		})
		.map(({ id }) => id);
}
