import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { chatHistory, messageStory } from "#test/discord/messageStory.ts";

const REFUSED = { code: 50_035, message: "Invalid Form Body", refused: 400 };
const field = { name: "n", value: "v" };

const limits: readonly (readonly [string, readonly object[], readonly object[]])[] = [
	["a title of 256 characters", [{ title: "t".repeat(256) }], [{ title: "t".repeat(257) }]],
	["a description of 4096 characters", [{ description: "d".repeat(4096) }], [{ description: "d".repeat(4097) }]],
	["25 fields", [{ fields: Array.from({ length: 25 }, () => field) }], [{ fields: Array.from({ length: 26 }, () => field) }]],
	["a field name of 256 characters", [{ fields: [{ ...field, name: "n".repeat(256) }] }], [{ fields: [{ ...field, name: "n".repeat(257) }] }]],
	["a field value of 1024 characters", [{ fields: [{ ...field, value: "v".repeat(1024) }] }], [{ fields: [{ ...field, value: "v".repeat(1025) }] }]],
	["a footer of 2048 characters", [{ footer: { text: "f".repeat(2048) } }], [{ footer: { text: "f".repeat(2049) } }]],
	["an author name of 256 characters", [{ author: { name: "a".repeat(256) } }], [{ author: { name: "a".repeat(257) } }]],
	[
		"6000 characters over all its embeds",
		[{ description: "d".repeat(3000) }, { description: "d".repeat(2000), fields: [{ name: "n".repeat(200), value: "v".repeat(800) }] }],
		[{ description: "d".repeat(3000) }, { description: "d".repeat(2000), fields: [{ name: "n".repeat(200), value: "v".repeat(801) }] }],
	],
];

messageStory.it("Discord accepts an embed at each limit and refuses one more with code 50035", [chatHistory], function* ({ send }) {
	yield* outcomes(
		limits.flatMap(([limit, allowed, over]) => [
			[limit, () => send({ embeds: allowed }), expect.objectContaining({ embeds: allowed.map((embed) => ({ type: "rich", ...embed })) })] as const,
			[`more than ${limit}`, () => send({ embeds: over }), REFUSED] as const,
		]),
	);
});

messageStory.it("Discord leaves the space around an embed's text out of its limits", [chatHistory], function* ({ send }) {
	const embeds = [{ description: `${"d".repeat(4096)}\n`, title: ` ${"t".repeat(256)} ` }, { description: `${"d".repeat(1648)}\n` }];

	expect(yield* send({ embeds })).toMatchObject({ embeds });
});

messageStory.it("an embed field without a value is refused with code 50035", [chatHistory], function* ({ send }) {
	expect(yield* send({ embeds: [{ fields: [{ name: "n" }] }] })).toStrictEqual(REFUSED);
});

messageStory.it(
	"an edit to an embed over the limit is refused and leaves the message as it was",
	[chatHistory],
	function* ({ editMessage, message, send }) {
		yield* send({ content: "Release", embeds: [{ title: "1.2" }] });

		yield* outcomes([
			["the edit", () => editMessage("Release", { embeds: [{ title: "t".repeat(257) }] }), REFUSED],
			["the message", () => message("Release"), expect.objectContaining({ embeds: [{ title: "1.2", type: "rich" }] })],
		]);
	},
);
