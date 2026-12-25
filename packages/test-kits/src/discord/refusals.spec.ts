import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { botStory, storyGuild } from "#test/discord/botStory.ts";

const INVALID_FORM = { code: 50_035, message: "Invalid Form Body", refused: 400 };

botStory.it("Discord refuses an empty message, conflicting allowed mentions and a reply to an unknown message", [storyGuild], function* ({ send }) {
	yield* outcomes([
		["empty message", () => send({ embeds: [] }), { code: 50_006, message: "Cannot send an empty message", refused: 400 }],
		["users parsed and listed", () => send({ "allowed_mentions": { parse: ["users"], users: ["201"] }, content: "<@201>" }), INVALID_FORM],
		["reply to an unknown message", () => send({ content: "hi", "message_reference": { "message_id": "1" } }), INVALID_FORM],
		["reply allowed to miss", () => send({ content: "hi", "message_reference": { "fail_if_not_exists": false, "message_id": "1" } }), "hi"],
	]);
});

botStory.it(
	"the bot edits its own message but not another author's, and editing or deleting a missing message fails",
	[storyGuild],
	function* ({ aliceWrote, deleteMessage, editMessage, wrote }) {
		const own = yield* wrote("111", "draft");
		const hers = yield* aliceWrote("111", "hello");
		const unknown = { code: 10_008, message: "Unknown Message", refused: 404 };

		yield* outcomes([
			["own message", () => editMessage("111", own, { content: "final" }), "final"],
			[
				"alice's message",
				() => editMessage("111", hers, { content: "hijacked" }),
				{ code: 50_005, message: "Cannot edit a message authored by another user", refused: 403 },
			],
			["editing a missing message", () => editMessage("111", "1", { content: "x" }), unknown],
			["deleting a missing message", () => deleteMessage("111", "1"), unknown],
		]);
	},
);

botStory.it(
	"the bot answers an interaction once with a type Discord knows, and follows up only after that",
	[storyGuild],
	function* ({ answer, followUp, interact }) {
		yield* interact();

		yield* outcomes([
			["follow-up before the answer", () => followUp("too early"), { code: 10_015, message: "Unknown Webhook", refused: 404 }],
			["unknown answer type", () => answer(2, "Releasing"), INVALID_FORM],
			["answer", () => answer(4, "Releasing"), undefined],
			["second answer", () => answer(4, "again"), { code: 40_060, message: "Interaction has already been acknowledged.", refused: 400 }],
			["follow-up", () => followUp("Notes posted"), "Notes posted"],
		]);
	},
);

botStory.it("an edit in an archived thread is refused until a new message unarchives it", [storyGuild], function* ({ editMessage, post, wrote }) {
	const first = yield* wrote("402", "first");

	yield* outcomes([
		["an edit", () => editMessage("402", first, { content: "changed" }), { code: 50_083, message: "Thread is archived", refused: 400 }],
		["a new message", () => post("402", "back again"), "back again"],
		["an edit now", () => editMessage("402", first, { content: "changed" }), "changed"],
	]);
});

botStory.it(
	"Discord refuses a role or member it does not know, a recipient that is no user id and a token it never accepted",
	[storyGuild],
	function* ({ acceptToken, grantRole, openDirectMessage, statusWith }) {
		yield* acceptToken("second-bot-token");

		yield* outcomes([
			["an unknown role", () => grantRole("201", "999"), { code: 10_011, message: "Unknown Role", refused: 404 }],
			["a user outside the guild", () => grantRole("999", "333"), { code: 10_007, message: "Unknown Member", refused: 404 }],
			["a recipient named alice", () => openDirectMessage("alice"), INVALID_FORM],
			["an accepted token", () => statusWith("second-bot-token"), 200],
			["an unknown token", () => statusWith("unknown-token"), 401],
		]);
	},
);

botStory.it("a seed or a reading that names what Discord cannot have fails the story", [storyGuild], function* ({ misreads, misseeds }) {
	yield* outcomes([
		["an id that is a name", () => misseeds({ id: "deploy" }), 'Message id "deploy" is not a snowflake.'],
		["an id used once", () => misseeds({ id: "175928847299117063" }), "accepted"],
		["the same id again", () => misseeds({ id: "175928847299117063" }), "The fake Discord already has a message 175928847299117063"],
		["no date", () => misseeds({ sentAt: "yesterday" }), 'Message time "yesterday" is not a date.'],
		[
			"a time before Discord",
			() => misseeds({ sentAt: "2014-01-01T00:00:00Z" }),
			'Message time "2014-01-01T00:00:00Z" is before 2015, where Discord\'s ids begin.',
		],
		["an unknown channel", () => misreads({ channel: "999" }), "The fake Discord has no channel 999"],
		["an unknown member", () => misreads({ member: "999" }), "The fake Discord has no member 999 in guild 222"],
	]);
});
