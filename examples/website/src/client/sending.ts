import { thinned, toPath } from "#client/distance.ts";
import type { Rub } from "#client/rubsOn.ts";
import type { Pass } from "#client/wiping.ts";
import type { Rub as Saved } from "#modules/chalk/shapes.ts";

const RUBS_TO_NOTHING = 4;
const SLACK = 3;

function isUnsent({ over, points, sent }: Pass) {
	return over.size > 0 && points.length > sent.count;
}

export function hasUnsent(passes: readonly Pass[]) {
	return passes.some(isUnsent);
}

// What the server has stays as it is, so that a line that somebody watches only grows at its end.
export function sending(passes: readonly Pass[]): readonly Pass[] {
	return passes.map((pass) => {
		const { points, sent } = pass;
		const more = thinned(points.slice(Math.max(0, sent.count - 1)), SLACK);
		return isUnsent(pass) ? { ...pass, sent: { count: points.length, points: [...sent.points, ...more.slice(Math.min(1, sent.count))] } } : pass;
	});
}

export function rubsToSave(before: readonly Pass[], after: readonly Pass[]): readonly (typeof Saved.Type)[] {
	return after.filter((pass, index) => pass !== before[index]).map(({ key, part, sent, size }) => ({ key, part, points: sent.points, size }));
}

// The chalk of which hardly anything is left, once each part of it was rubbed often enough by anybody.
export function goneUnder(passes: readonly Pass[], others: ReadonlyMap<number, readonly Rub[]>): readonly number[] {
	const touched = new Map(passes.flatMap(({ over }) => [...over]));
	return [...touched]
		.filter(([id, marks]) => {
			const own = passes.filter(({ over }) => over.has(id));
			const all = [...own, ...(others.get(id) ?? []).filter(({ key }) => own.every((pass) => pass.key !== key))];
			return marks.every((mark) => all.filter(({ points, size }) => toPath(mark, points) < size / 2).length >= RUBS_TO_NOTHING);
		})
		.map(([id]) => id);
}
