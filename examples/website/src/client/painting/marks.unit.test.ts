import { DateTime } from "effect";
import { expect, it } from "vitest";
import { marksOf } from "#client/painting/marks.ts";
import type { Rub } from "#client/rubsOn.ts";
import { note } from "#client/test-support/note.ts";

it("paints a rub between the line that was there before it and the line that came after it", () => {
	const rub: Rub = {
		beganAt: DateTime.makeUnsafe(200),
		key: "rub",
		part: "ask-words",
		points: [
			[0, 0],
			[50, 0],
		],
		size: 60,
		strength: 1,
		tool: "wiper",
	};
	const notes = [note({ createdAt: DateTime.makeUnsafe(300), id: 2 }), note({ id: 1 })];

	expect(marksOf({ isFresh: () => false, notes, openedAt: 0, replays: false, wiped: [rub] }).map(({ key }) => key)).toStrictEqual([
		"note-1",
		"rub-rub",
		"note-2",
	]);
});
