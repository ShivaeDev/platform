import type { Chalk, PARTS, Rub } from "#modules/chalk/shapes.ts";

type Rubs = readonly (typeof Rub.Type)[];

// One move of the wiper. All lengths are thousandths of a part's width, like the points of a line.
export interface Swipe {
	readonly letters: Rubs;
	readonly parts: readonly {
		readonly part: (typeof PARTS)[number];
		readonly radius: number;
		readonly spots: readonly (readonly [number, number])[];
		readonly tall: number;
	}[];
}

export function rubbedBy(notes: readonly (typeof Chalk.Type)[], { letters, parts }: Swipe): Rubs {
	const points = notes.flatMap(({ gone, id, part: isIn, stage, strokes, x, y }) => {
		const swiped = parts.find(({ part }) => part === isIn);
		if (strokes === null || stage !== "live" || swiped === undefined) {
			return [];
		}
		const { radius, spots, tall } = swiped;
		const isGone = new Set(gone);
		const top = (y / 1000) * tall;
		const rubbed = strokes.flat().flatMap(([toX, toY], index) => {
			const isHit = !isGone.has(index) && spots.some((spot) => Math.hypot(x + toX - spot[0], top + toY - spot[1]) < radius);
			return isHit ? [index] : [];
		});
		return rubbed.length === 0 ? [] : [{ gone: rubbed, id }];
	});
	return [...points, ...letters];
}

export function together(rubs: Rubs, more: Rubs): Rubs {
	const all = new Map(rubs.map(({ gone, id }) => [id, gone]));
	for (const { gone, id } of more) {
		all.set(id, [...new Set([...(all.get(id) ?? []), ...gone])]);
	}
	return [...all].map(([id, gone]) => ({ gone, id }));
}
