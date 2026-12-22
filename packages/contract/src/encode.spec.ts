import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { encodeStory } from "#test/encodeStory.ts";

encodeStory.it(
	"a payload that fails its struct check is refused before it reaches the handler, and a valid one arrives with its fields transformed",
	[],
	function* ({ received, save }) {
		const refused = expect.objectContaining({ message: expect.stringContaining("Start must precede end"), refusal: "BadRequest" });

		yield* outcomes([
			["checked as it is built", () => save("save", 5, 2), refused],
			["checked as it is encoded", () => save("saveEncoded", 5, 2), refused],
			["reached the handler", () => received(), []],
			["a valid one, checked as it is built", () => save("save", 2, 5), "2 to 5"],
			["a valid one, checked as it is encoded", () => save("saveEncoded", 1, 4), "1 to 4"],
			[
				"reached the handler after those",
				() => received(),
				[
					{ end: 5, start: 2 },
					{ end: 4, start: 1 },
				],
			],
		]);
	},
);
