import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { defectLine } from "#test/discord/defectLine.ts";
import { directoryStory, storyGuild } from "#test/discord/directoryStory.ts";
import { chatHistory, messageStory } from "#test/discord/messageStory.ts";

messageStory.it("a channel's messages read back oldest first with what the bot posted", [chatHistory], function* ({ messagesIn, send }) {
	yield* send({ embeds: [{ title: "Release" }] });

	expect(yield* messagesIn("111")).toMatchObject([
		{ content: "one" },
		{ content: "two" },
		{ content: "three" },
		{ content: "four" },
		{ content: "five" },
		{ author: { username: "story-bot" }, embeds: [{ title: "Release" }] },
	]);
});

messageStory.it(
	"messages read back earlier keep what they said when the bot edits one",
	[chatHistory],
	function* ({ editMessage, messagesIn, send }) {
		yield* send({ content: "draft" });
		const before = yield* messagesIn("111");

		yield* editMessage("draft", { content: "final" });

		expect(before.at(-1)).toMatchObject({ content: "draft" });
		expect((yield* messagesIn("111")).at(-1)).toMatchObject({ content: "final" });
	},
);

messageStory.it(
	"a private deferred reply stays private after the bot fills it in, and a public one stays public even when the edit asks for private",
	[chatHistory],
	function* ({ answer, editOriginal, interact, messagesIn }) {
		yield* interact({ data: { name: "invite" } });
		yield* answer(5, { flags: 64 });

		expect((yield* messagesIn("111")).at(-1)).toMatchObject({ content: "", flags: 192 });

		yield* editOriginal({ content: "Your invite", flags: 4 });

		expect((yield* messagesIn("111")).at(-1)).toMatchObject({ content: "Your invite", flags: 68 });

		yield* interact({ data: { name: "release" } });
		yield* answer(5);
		yield* editOriginal({ content: "Released", flags: 64 });

		expect((yield* messagesIn("111")).at(-1)).toMatchObject({ content: "Released", flags: 0 });
	},
);

directoryStory.it(
	"a member's roles and a thread's archived state read back as the bot changes them",
	[storyGuild],
	function* ({ grantRole, post, rolesOf, thread }) {
		yield* outcomes([
			["alice's roles before", () => rolesOf("201"), ["333"]],
			[
				"the archived thread before",
				() => thread("402"),
				expect.objectContaining({ "thread_metadata": expect.objectContaining({ archived: true }) }),
			],
		]);

		yield* grantRole("201", "334");
		yield* post("402", "one more thing");

		yield* outcomes([
			["alice's roles", () => rolesOf("201"), ["333", "334"]],
			["the thread", () => thread("402"), expect.objectContaining({ "thread_metadata": expect.objectContaining({ archived: false }) })],
		]);
	},
);

directoryStory.it(
	"reading back a channel, member or thread the fake does not know fails the story, and a known channel without messages reads empty",
	[storyGuild],
	function* ({ messagesIn, rolesOf, thread }) {
		yield* outcomes([
			["an unknown channel", () => defectLine(messagesIn("999")), "The fake Discord has no channel 999"],
			["an unknown member", () => defectLine(rolesOf("999")), "The fake Discord has no member 999 in guild 222"],
			["an unknown thread", () => defectLine(thread("999")), "The fake Discord has no thread 999"],
			["a silent channel", () => messagesIn("111"), []],
		]);
	},
);
