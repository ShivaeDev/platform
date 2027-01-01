import { DateTime } from "effect";
import { expect, it } from "vitest";
import {
	drawnLineAttributes,
	flowerAttributes,
	lookAttributes,
	textAttributes,
	wipeAttributes,
} from "#modules/chalk/server/visitorSpanAttributes.ts";

const beganAt = DateTime.makeUnsafe(0);
const line = { beganAt, colour: "blue", done: false, noteId: null, piece: [], sheet: "ask-words", strength: 3, tool: "spray", x: 1, y: 1 } as const;

it("a visitor's commands describe their tools, colours, sheets, strengths and counts, and never a text or a name", () => {
	const drawn = drawnLineAttributes([line, { ...line, colour: "pink", done: true, noteId: 7, strength: 1, tool: "chalk" }, { ...line, done: true }]);
	const look = lookAttributes({ coat: "belly", colour: "pink", face: "wink", hat: "top", name: "Lisbon", temperament: "loopy", wings: "bat" });
	const flower = flowerAttributes([{ colour: "red" }, { colour: "blue" }, { colour: "red" }]);
	const wipe = wipeAttributes({
		wipedNoteIds: [3, 4],
		wiperPaths: [{ beganAt, key: "first pass", points: [], sheet: "bugs-stage", size: 100, strength: 2, tool: "smudge" }],
	});
	const text = textAttributes({ colour: "yellow", sheet: "tunnel-words" });

	expect({ drawn, flower, look, text, wipe }).toStrictEqual({
		drawn: {
			"chalk.colours": "blue pink",
			"chalk.lines": 3,
			"chalk.lines.done": 2,
			"chalk.lines.started": 2,
			"chalk.sheets": "ask-words",
			"chalk.strengths": "1 3",
			"chalk.tools": "chalk spray",
		},
		flower: { "chalk.petal.colours": "blue red", "chalk.petals": 3 },
		look: {
			"chalk.coat": "belly",
			"chalk.colour": "pink",
			"chalk.face": "wink",
			"chalk.hat": "top",
			"chalk.temperament": "loopy",
			"chalk.wings": "bat",
		},
		text: { "chalk.colour": "yellow", "chalk.sheet": "tunnel-words" },
		wipe: {
			"chalk.sheets": "bugs-stage",
			"chalk.strengths": "2",
			"chalk.tools": "smudge",
			"chalk.wiped_notes": 2,
			"chalk.wiper_paths": 1,
		},
	});
});
