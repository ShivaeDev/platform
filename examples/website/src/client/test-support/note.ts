import { DateTime } from "effect";
import type { PublicCreature, PublicNote } from "#modules/chalk/shapes.ts";

const PIP: typeof PublicCreature.Type = {
	coat: "plain",
	colour: "pink",
	face: "smile",
	hat: "none",
	id: 1,
	name: "Pip",
	temperament: "calm",
	wings: "round",
};

// A finished line of three points on the top edge of a sheet, 200 thousandths of its width long, drawn from 100 to 900 milliseconds. A test
// passes only the fields it is about.
export function note(changes: Partial<typeof PublicNote.Type> = {}): typeof PublicNote.Type {
	return {
		checkedAt: null,
		colour: "blue",
		createdAt: DateTime.makeUnsafe(100),
		creature: PIP,
		endedAt: null,
		id: 5,
		liveAt: DateTime.makeUnsafe(900),
		pieces: [
			[
				[0, 0],
				[100, 0],
				[200, 0],
			],
		],
		sheet: "ask-words",
		stage: "live",
		strength: 2,
		text: null,
		tool: "chalk",
		x: 0,
		y: 0,
		...changes,
	};
}
