import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { directoryStory, storyGuild } from "#test/discord/directoryStory.ts";

const MISSING_ACCESS = { code: 50_001, message: "Missing Access", refused: 403 };

directoryStory.it(
	"a channel denied to the bot answers 403 Missing Access to reading it, its history and a post, and answers again once the denial is lifted",
	[storyGuild],
	function* ({ channel, denyChannel, messages, post }) {
		const denial = yield* denyChannel("111");

		yield* outcomes([
			["the channel", () => channel("111"), MISSING_ACCESS],
			["its history", () => messages("111"), MISSING_ACCESS],
			["a post", () => post("111", "hello"), MISSING_ACCESS],
			["another channel", () => post("112", "hello"), "hello"],
		]);

		yield* denial.lift;

		expect(yield* post("111", "hello again")).toBe("hello again");
	},
);

directoryStory.it(
	"a member list denied to the bot answers 403 Missing Access, while one member still reads",
	[storyGuild],
	function* ({ denyMemberList, member, members }) {
		yield* denyMemberList();

		yield* outcomes([
			["member list", () => members("?limit=2"), MISSING_ACCESS],
			["bob", () => member("202"), expect.objectContaining({ nick: "Bobby" })],
		]);
	},
);

directoryStory.it(
	"a direct message to a user who refuses them answers 403 code 50007, and another user still receives theirs",
	[storyGuild],
	function* ({ directMessage, openDirectMessage, refuseDirectMessages }) {
		yield* refuseDirectMessages("202");

		yield* openDirectMessage("201");
		yield* openDirectMessage("202");

		yield* outcomes([
			["to bob", () => directMessage("502", "hi bob"), { code: 50_007, message: "Cannot send messages to this user", refused: 403 }],
			["to alice", () => directMessage("501", "hi alice"), "hi alice"],
		]);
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
	"an archived thread denied to the bot is still listed as archived, and reading its messages answers 403 Missing Access",
	[storyGuild],
	function* ({ archivedThreads, denyChannel, messages }) {
		yield* denyChannel("402");

		yield* outcomes([
			[
				"archived threads",
				() => archivedThreads(),
				expect.objectContaining({ threads: [expect.objectContaining({ id: "403" }), expect.objectContaining({ id: "402" })] }),
			],
			["its messages", () => messages("402"), MISSING_ACCESS],
		]);
	},
);

directoryStory.it(
	"a thread archived after the bot listed it leaves the active threads, joins the archived ones and reads as archived",
	[storyGuild],
	function* ({ activeThreads, archiveThread, archivedThreads, channel }) {
		expect(yield* activeThreads()).toMatchObject({ threads: [{ id: "401" }] });

		yield* archiveThread("401", "2026-04-01T00:00:00.000000+00:00");

		yield* outcomes([
			["active threads", () => activeThreads(), { members: [], threads: [] }],
			["newest archived thread", () => archivedThreads("?limit=1"), expect.objectContaining({ threads: [expect.objectContaining({ id: "401" })] })],
			["the thread", () => channel("401"), expect.objectContaining({ "thread_metadata": expect.objectContaining({ archived: true }) })],
		]);
	},
);

directoryStory.it(
	"during a REST outage every route answers 503, and Discord answers again once it ends",
	[storyGuild],
	function* ({ goesDown, statusWith }) {
		const outage = yield* goesDown();

		yield* outcomes([
			["current user", () => statusWith("story-discord-token", "/users/@me"), 503],
			["guild", () => statusWith("story-discord-token", "/guilds/222"), 503],
			["gateway", () => statusWith("story-discord-token", "/gateway/bot"), 503],
		]);

		yield* outage.lift;

		yield* outcomes([["guild after the outage", () => statusWith("story-discord-token", "/guilds/222"), 200]]);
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
