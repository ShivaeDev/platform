import { isNear, thinned } from "#client/distance.ts";
import { placeOnSheet } from "#client/placeOnSheet.ts";
import type { Rub, RubsOn } from "#client/rubsOn.ts";
import type { Pass } from "#client/wiping.ts";
import type { Chalk, Rub as Saved } from "#modules/chalk/shapes.ts";

const RUBS_TO_NOTHING = 4;
const RUBS = { 1: 1, 2: 2, 3: 4 };
const SLACK = 3;

function unsentOverChalk(passes: readonly Pass[], rubs: RubsOn) {
	const over = new Set([...rubs.values()].flat().map(({ key }) => key));
	return new Set(
		passes.filter(({ key, points, sent, tool }) => points.length > sent.count && (tool === "drop" || over.has(key))).map(({ key }) => key),
	);
}

export function hasUnsent(passes: readonly Pass[], rubs: RubsOn) {
	return unsentOverChalk(passes, rubs).size > 0;
}

// What the server has stays as it is, so that a line that somebody watches only grows at its end.
export function sending(passes: readonly Pass[], rubs: RubsOn): readonly Pass[] {
	const waiting = unsentOverChalk(passes, rubs);
	return passes.map((pass) => {
		const { key, points, sent, tool } = pass;
		if (!waiting.has(key)) {
			return pass;
		}
		const more = thinned(points.slice(Math.max(0, sent.count - 1)), tool === "wiper" ? SLACK : 0);
		return { ...pass, sent: { count: points.length, points: [...sent.points, ...more.slice(Math.min(1, sent.count))] } };
	});
}

export function rubsToSave(before: readonly Pass[], after: readonly Pass[]): readonly (typeof Saved.Type)[] {
	return after
		.filter((pass, index) => pass !== before[index])
		.map(({ beganAt, key, part, sent, size, strength, tool }) => ({ beganAt, key, part, points: sent.points, size, strength, tool }));
}

function marksOf(note: typeof Chalk.Type, passes: readonly Pass[]) {
	const { x, y } = placeOnSheet(note);
	return (
		note.strokes?.flat().map(([toX, toY]) => [x + toX, y + toY] as const) ?? passes.find(({ letters }) => letters.has(note.id))?.letters.get(note.id)
	);
}

function isGone(mark: readonly [number, number], over: readonly Rub[]) {
	let sum = 0;
	return over.some(({ points, size, strength }) => {
		sum += isNear(mark, points, size / 2) ? RUBS[strength] : 0;
		return sum >= RUBS_TO_NOTHING;
	});
}

// The chalk of which hardly anything is left, once each part of it was rubbed often enough by anybody.
export function goneUnder(notes: readonly (typeof Chalk.Type)[], passes: readonly Pass[], rubs: RubsOn): readonly number[] {
	const own = new Set(passes.map(({ key }) => key));
	return notes
		.filter((note) => {
			const over = (rubs.get(note.id) ?? []).filter(({ tool }) => tool === "wiper");
			return note.stage === "live" && over.some(({ key }) => own.has(key)) && marksOf(note, passes)?.every((mark) => isGone(mark, over));
		})
		.map(({ id }) => id);
}
