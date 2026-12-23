import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { chatHistory, messageStory } from "#test/discord/messageStory.ts";

const REFUSED = { code: 50_035, message: "Invalid Form Body", refused: 400 };
const field = { name: "n", value: "v" };

messageStory.it("Discord refuses an embed that is over any of its limits with code 50035", [chatHistory], function* ({ send }) {
	yield* outcomes([
		["a title of 300 characters", () => send({ embeds: [{ title: "t".repeat(300) }] }), REFUSED],
		["a description of 5000 characters", () => send({ embeds: [{ description: "d".repeat(5000) }] }), REFUSED],
		["30 fields", () => send({ embeds: [{ fields: Array.from({ length: 30 }, () => field) }] }), REFUSED],
		["a field name of 300 characters", () => send({ embeds: [{ fields: [{ ...field, name: "n".repeat(300) }] }] }), REFUSED],
		["a field value of 2000 characters", () => send({ embeds: [{ fields: [{ ...field, value: "v".repeat(2000) }] }] }), REFUSED],
		["a footer of 3000 characters", () => send({ embeds: [{ footer: { text: "f".repeat(3000) } }] }), REFUSED],
		["an author name of 300 characters", () => send({ embeds: [{ author: { name: "a".repeat(300) } }] }), REFUSED],
		["8000 characters over two embeds", () => send({ embeds: [{ description: "d".repeat(4000) }, { description: "d".repeat(4000) }] }), REFUSED],
	]);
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
