import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { directoryStory, storyGuild } from "#test/discord/directoryStory.ts";

const MISSING_ACCESS = { code: 50_001, message: "Missing Access", refused: 403 };

directoryStory.it(
	"a channel denied to the bot answers 403 Missing Access to reading it, its history and archived threads, a post, an edit and a delete, and answers again once the denial is lifted",
	[storyGuild],
	function* ({ archivedThreads, botMessageIn, channel, deleteMessage, denyChannel, editMessage, messages, post }) {
		const earlier = yield* botMessageIn("111", "earlier");
		const denial = yield* denyChannel("111");

		yield* outcomes([
			["the channel", () => channel("111"), MISSING_ACCESS],
			["its history", () => messages("111"), MISSING_ACCESS],
			["its archived threads", () => archivedThreads(), MISSING_ACCESS],
			["a post", () => post("111", "hello"), MISSING_ACCESS],
			["an edit", () => editMessage("111", earlier, "changed"), MISSING_ACCESS],
			["a delete", () => deleteMessage("111", earlier), MISSING_ACCESS],
			["another channel", () => post("112", "hello"), "hello"],
		]);

		yield* denial.lift;

		expect(yield* post("111", "hello again")).toBe("hello again");
	},
);

directoryStory.it(
	"a member list denied to the bot answers 403 Missing Access while one member still reads, and lists again once the denial is lifted",
	[storyGuild],
	function* ({ denyMemberList, member, members }) {
		const denial = yield* denyMemberList();

		yield* outcomes([
			["member list", () => members("?limit=2"), MISSING_ACCESS],
			["bob", () => member("202"), expect.objectContaining({ nick: "Bobby" })],
		]);

		yield* denial.lift;

		yield* outcomes([["member list after the lift", () => members("?limit=2"), [expect.objectContaining({}), expect.objectContaining({})]]]);
	},
);

directoryStory.it(
	"a direct message to a user who refuses them answers 403 code 50007 until lifted, and another user still receives theirs",
	[storyGuild],
	function* ({ directMessage, openDirectMessage, refuseDirectMessages }) {
		const refusal = yield* refuseDirectMessages("202");

		yield* openDirectMessage("201");
		yield* openDirectMessage("202");

		yield* outcomes([
			["to bob", () => directMessage("502", "hi bob"), { code: 50_007, message: "Cannot send messages to this user", refused: 403 }],
			["to alice", () => directMessage("501", "hi alice"), "hi alice"],
		]);

		yield* refusal.lift;

		expect(yield* directMessage("502", "hi again")).toBe("hi again");
	},
);

directoryStory.it(
	"opening a direct message with a recipient that is not a snowflake answers 400 code 50035",
	[storyGuild],
	function* ({ openDirectMessage }) {
		expect(yield* openDirectMessage("alice")).toStrictEqual({ code: 50_035, message: "Invalid Form Body", refused: 400 });
	},
);

directoryStory.it(
	"a second accepted bot token reaches Discord, and a token Discord never accepted answers 401",
	[storyGuild],
	function* ({ acceptToken, statusWith }) {
		yield* outcomes([["second token before Discord accepts it", () => statusWith("second-bot-token", "/users/@me"), 401]]);

		yield* acceptToken("second-bot-token");

		yield* outcomes([
			["second token", () => statusWith("second-bot-token", "/users/@me"), 200],
			["first token", () => statusWith("story-discord-token", "/users/@me"), 200],
			["unknown token", () => statusWith("unknown-token", "/users/@me"), 401],
		]);
	},
);

directoryStory.it(
	"in an archived thread an edit answers 400 code 50083 and a delete still works, and a new message unarchives the thread",
	[storyGuild],
	function* ({ activeThreads, botMessageIn, channel, deleteMessage, editMessage, post }) {
		const first = yield* botMessageIn("402", "first");
		const second = yield* botMessageIn("402", "second");

		yield* outcomes([
			["the thread before", () => channel("402"), expect.objectContaining({ "thread_metadata": expect.objectContaining({ archived: true }) })],
			["an edit", () => editMessage("402", first, "changed"), { code: 50_083, message: "Thread is archived", refused: 400 }],
			["a delete", () => deleteMessage("402", second), "deleted"],
		]);

		yield* post("402", "back again");

		yield* outcomes([
			[
				"active threads",
				() => activeThreads(),
				expect.objectContaining({ threads: expect.arrayContaining([expect.objectContaining({ id: "402" })]) }),
			],
			["the thread", () => channel("402"), expect.objectContaining({ "thread_metadata": expect.objectContaining({ archived: false }) })],
			["an edit now", () => editMessage("402", first, "changed"), "changed"],
		]);
	},
);
