import { Effect } from "effect";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { chatHistory, messageStory } from "#test/discord/messageStory.ts";

const ROW = { components: [{ "custom_id": "approve", label: "Approve", style: 1, type: 2 }], type: 1 };
const plain = { attachments: [], components: [], editedTimestamp: null, embeds: [], flags: 0, type: 0 };

messageStory.it(
	"an embed-only reply with components reads back with Discord's rich embed and reply reference",
	[chatHistory],
	function* ({ replyTo }) {
		const sent = yield* replyTo("two", {
			"allowed_mentions": { parse: [] },
			components: [ROW],
			embeds: [{ description: "Release 1.2 is out", title: "Release" }],
		});

		expect(sent).toStrictEqual({
			...plain,
			author: "story-bot",
			components: [ROW],
			content: "",
			embeds: [{ description: "Release 1.2 is out", title: "Release", type: "rich" }],
			referencedMessage: { content: "two" },
			type: 19,
		});
	},
);

messageStory.it(
	"Discord refuses an empty message, conflicting allowed mentions and a reply to an unknown message",
	[chatHistory],
	function* ({ send }) {
		yield* outcomes([
			["empty message", () => send({ embeds: [] }), { code: 50_006, message: "Cannot send an empty message", refused: 400 }],
			[
				"users parsed and listed",
				() => send({ "allowed_mentions": { parse: ["users"], users: ["201"] }, content: "<@201>" }),
				{ code: 50_035, message: "Invalid Form Body", refused: 400 },
			],
			[
				"reply to an unknown message",
				() => send({ content: "hi", "message_reference": { "message_id": "1" } }),
				{ code: 50_035, message: "Invalid Form Body", refused: 400 },
			],
			[
				"reply allowed to miss",
				() => send({ content: "hi", "message_reference": { "fail_if_not_exists": false, "message_id": "1" } }),
				{ ...plain, author: "story-bot", content: "hi" },
			],
		]);
	},
);

messageStory.it(
	"channel history reads newest first and pages with limit, before and after",
	[chatHistory],
	function* ({ history, historyAfter, historyBefore }) {
		yield* outcomes([
			["whole history", () => history(), ["five", "four", "three", "two", "one"]],
			["newest two", () => history("?limit=2"), ["five", "four"]],
			["one before three", () => historyBefore("three", 1), ["two"]],
			["two after two", () => historyAfter("two", 2), ["four", "three"]],
		]);
	},
);

messageStory.it("seeded messages carry their author, timestamp, attachments and reactions", [chatHistory], function* ({ message }) {
	yield* outcomes([
		[
			"timestamp",
			() => message("one"),
			expect.objectContaining({ author: expect.objectContaining({ username: "alice" }), timestamp: "2026-01-01T00:00:01.000Z" }),
		],
		["reactions", () => message("two"), expect.objectContaining({ reactions: [{ count: 2, emoji: { id: null, name: "👍" }, me: false }] })],
		[
			"attachments",
			() => message("three"),
			expect.objectContaining({ attachments: [{ filename: "notes.txt", id: "900", size: 12, url: "https://cdn.discord.test/notes.txt" }] }),
		],
		["no reactions", () => message("four"), expect.not.objectContaining({ reactions: expect.anything() })],
	]);
});

messageStory.it(
	"the bot edits its own message but not another author's, and editing or deleting a missing message fails",
	[chatHistory],
	function* ({ editMessage, removeMessage, send }) {
		yield* send({ content: "draft" });

		yield* outcomes([
			[
				"own message",
				() => editMessage("draft", { content: "final" }),
				{ ...plain, author: "story-bot", content: "final", editedTimestamp: "2026-01-01T00:00:07.000Z" },
			],
			[
				"alice's message",
				() => editMessage("one", { content: "hijacked" }),
				{ code: 50_005, message: "Cannot edit a message authored by another user", refused: 403 },
			],
			["editing a missing message", () => editMessage("never sent", { content: "x" }), { code: 10_008, message: "Unknown Message", refused: 404 }],
			["deleting a missing message", () => removeMessage("1"), { code: 10_008, message: "Unknown Message", refused: 404 }],
		]);
	},
);

messageStory.it(
	"a slash command reaches the bot over the gateway, its answer becomes the original message the bot edits and follows up",
	[chatHistory],
	function* ({ answer, connect, editOriginal, followUp, interact, lastMessage, nextEvent }) {
		yield* connect();
		yield* interact({ data: { name: "release" } });
		expect(yield* nextEvent()).toMatchObject({
			data: { data: { name: "release" }, member: { user: { username: "alice" } }, type: 2 },
			type: "INTERACTION_CREATE",
		});

		yield* answer(4, { content: "Releasing" });

		yield* outcomes([
			["answered message", () => lastMessage(), { ...plain, author: "story-bot", content: "Releasing" }],
			[
				"edited original",
				() => editOriginal({ content: "Released" }),
				{ ...plain, author: "story-bot", content: "Released", editedTimestamp: "2026-01-01T00:00:07.000Z" },
			],
			["follow-up", () => followUp({ content: "Notes posted", flags: 64 }), { ...plain, author: "story-bot", content: "Notes posted", flags: 64 }],
			["second answer", () => answer(4, { content: "again" }), { code: 40_060, message: "Interaction has already been acknowledged.", refused: 400 }],
		]);
	},
);

messageStory.it(
	"a deferred answer shows a loading message until the bot edits the original",
	[chatHistory],
	function* ({ answer, editOriginal, followUp, interact, lastMessage }) {
		yield* interact({ data: { name: "release" } });
		expect(yield* followUp({ content: "too early" })).toStrictEqual({ code: 10_015, message: "Unknown Webhook", refused: 404 });

		yield* answer(5);

		yield* outcomes([
			["loading message", () => lastMessage(), { ...plain, author: "story-bot", content: "", flags: 128 }],
			[
				"edited original",
				() => editOriginal({ content: "Done" }),
				{ ...plain, author: "story-bot", content: "Done", editedTimestamp: "2026-01-01T00:00:07.000Z" },
			],
		]);
	},
);

messageStory.it("a button press updates the message that holds the button", [chatHistory], function* ({ answer, interact, send, lastMessage }) {
	yield* send({ components: [ROW], content: "Approve the release?" });
	yield* interact({ data: { "custom_id": "approve" }, message: "Approve the release?", type: 3 });

	yield* answer(7, { components: [], content: "Approved by alice" });

	yield* outcomes([
		[
			"updated message",
			() => lastMessage(),
			{ ...plain, author: "story-bot", content: "Approved by alice", editedTimestamp: "2026-01-01T00:00:07.000Z" },
		],
	]);
});

messageStory.it(
	"a pong, a deferred update and a modal acknowledge the interaction without posting, and an unknown callback type is refused",
	[chatHistory],
	function* ({ answer, history, interact, send }) {
		yield* send({ components: [ROW], content: "Approve?" });

		yield* outcomes([
			["pong", () => Effect.andThen(interact({ data: {}, type: 1 }), () => answer(1)), undefined],
			[
				"deferred update",
				() => Effect.andThen(interact({ data: { "custom_id": "approve" }, message: "Approve?", type: 3 }), () => answer(6)),
				undefined,
			],
			[
				"modal",
				() =>
					Effect.andThen(interact({ data: { name: "feedback" } }), () => answer(9, { components: [], "custom_id": "feedback", title: "Feedback" })),
				undefined,
			],
			[
				"unknown callback type",
				() => Effect.andThen(interact({ data: { name: "feedback" } }), () => answer(2)),
				{ code: 50_035, message: "Invalid Form Body", refused: 400 },
			],
			["history", () => history("?limit=1"), ["Approve?"]],
		]);
	},
);
