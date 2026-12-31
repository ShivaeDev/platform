import { DateTime } from "effect";
import type { Chalk, Face } from "#modules/chalk/shapes.ts";

export const PIP: typeof Face.Type = {
	coat: "plain",
	colour: "pink",
	face: "smile",
	hat: "none",
	id: 1,
	manner: "calm",
	name: "Pip",
	wings: "round",
};

// A line of 200 from left to right that somebody finished.
export function note(some: Partial<typeof Chalk.Type> = {}): typeof Chalk.Type {
	return {
		by: PIP,
		checkedAt: null,
		colour: "blue",
		createdAt: DateTime.makeUnsafe(100),
		endedAt: null,
		id: 5,
		liveAt: DateTime.makeUnsafe(900),
		part: "forms",
		stage: "live",
		strength: 2,
		strokes: [
			[
				[0, 0],
				[100, 0],
				[200, 0],
			],
		],
		text: null,
		tool: "chalk",
		x: 0,
		y: 0,
		...some,
	};
}
