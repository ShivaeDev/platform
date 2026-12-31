import { DateTime } from "effect";
import { expect, it } from "vitest";
import { marksOf } from "#client/marks.ts";
import type { Rub } from "#client/rubsOn.ts";
import type { Chalk } from "#modules/chalk/shapes.ts";

function line(id: number, at: number): typeof Chalk.Type {
	return {
		by: { colour: "pink", hat: "none", id: 1, name: "Pip" },
		checkedAt: null,
		colour: "blue",
		createdAt: DateTime.makeUnsafe(at),
		endedAt: null,
		id,
		liveAt: DateTime.makeUnsafe(900),
		part: "forms",
		stage: "live",
		strokes: [
			[
				[0, 0],
				[100, 0],
			],
		],
		text: null,
		x: 0,
		y: 0,
	};
}

it("paints a rub between the line that was there before it and the line that came after it", () => {
	const rub: Rub = {
		beganAt: DateTime.makeUnsafe(200),
		key: "rub",
		part: "forms",
		points: [
			[0, 0],
			[50, 0],
		],
		size: 60,
	};
	const notes = [line(2, 300), line(1, 100)];

	expect(marksOf({ isFresh: () => false, notes, openedAt: 0, replays: false, wiped: [rub] }).map(({ key }) => key)).toStrictEqual([
		"note-1",
		"rub-rub",
		"note-2",
	]);
});
