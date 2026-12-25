import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { defectLine } from "#test/discord/defectLine.ts";
import { directoryStory, storyGuild } from "#test/discord/directoryStory.ts";
import { chatHistory, messageStory } from "#test/discord/messageStory.ts";

messageStory.it(
	"a channel's messages read back oldest first with what the bot posted, and an earlier reading keeps it when the bot edits",
	[chatHistory],
	function* ({ editMessage, messagesIn, send }) {
		yield* send({ content: "draft", embeds: [{ title: "Release" }] });
		const before = yield* messagesIn("111");

		yield* editMessage("draft", { content: "final" });

		const earlier = [{ content: "one" }, { content: "two" }, { content: "three" }, { content: "four" }, { content: "five" }];
		const posted = { author: { username: "story-bot" }, embeds: [{ title: "Release" }] };
		expect(before).toMatchObject([...earlier, { ...posted, content: "draft" }]);
		expect(yield* messagesIn("111")).toMatchObject([...earlier, { ...posted, content: "final" }]);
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

directoryStory.it("a member's roles read back as the bot changes them", [storyGuild], function* ({ grantRole, rolesOf }) {
	expect(yield* rolesOf("201")).toStrictEqual(["333"]);

	yield* grantRole("201", "334");

	expect(yield* rolesOf("201")).toStrictEqual(["333", "334"]);
});

directoryStory.it(
	"reading back a channel or member the fake does not know fails the story, and a known channel without messages reads empty",
	[storyGuild],
	function* ({ messagesIn, rolesOf }) {
		yield* outcomes([
			["an unknown channel", () => defectLine(messagesIn("999")), "The fake Discord has no channel 999"],
			["an unknown member", () => defectLine(rolesOf("999")), "The fake Discord has no member 999 in guild 222"],
			["a silent channel", () => messagesIn("111"), []],
		]);
	},
);
