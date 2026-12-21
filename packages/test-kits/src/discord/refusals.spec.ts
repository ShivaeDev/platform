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
	"a guild denied to the bot answers 403 Missing Access for the guild, its roles, members, channels and threads, one opened later included, and answers again once lifted",
	[storyGuild],
	function* ({ activeThreads, channel, denyGuild, grantRole, guild, guildChannels, member, messages, post, roles, threadOpens }) {
		const denial = yield* denyGuild();
		yield* threadOpens("404", "Opened later");

		yield* outcomes([
			["the guild", () => guild(), MISSING_ACCESS],
			["its channels", () => guildChannels(), MISSING_ACCESS],
			["its roles", () => roles(), MISSING_ACCESS],
			["its active threads", () => activeThreads(), MISSING_ACCESS],
			["bob", () => member("202"), MISSING_ACCESS],
			["a role for bob", () => grantRole("202", "333"), MISSING_ACCESS],
			["a post", () => post("112", "hello"), MISSING_ACCESS],
			["a thread's history", () => messages("401"), MISSING_ACCESS],
			["the later thread", () => channel("404"), MISSING_ACCESS],
		]);

		yield* denial.lift;

		expect(yield* post("112", "hello again")).toBe("hello again");
	},
);

directoryStory.it(
	"while a guild is denied, the bot's guild list still names it and a direct message still opens",
	[storyGuild],
	function* ({ botGuilds, denyGuild, openDirectMessage }) {
		yield* denyGuild();

		yield* outcomes([
			["the bot's guilds", () => botGuilds(), [expect.objectContaining({ id: "222" })]],
			["a direct message channel", () => openDirectMessage("202"), expect.objectContaining({ type: 1 })],
		]);
	},
);

directoryStory.it("a guild denied twice answers again only once both denials are lifted", [storyGuild], function* ({ denyGuild, guild }) {
	const first = yield* denyGuild();
	const second = yield* denyGuild();

	yield* first.lift;

	expect(yield* guild()).toStrictEqual(MISSING_ACCESS);

	yield* second.lift;

	expect(yield* guild()).toMatchObject({ id: "222" });
});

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

directoryStory.it(
	"in an archived thread an edit answers 400 code 50083 and a delete still works, and a new message unarchives the thread",
	[storyGuild],
	function* ({ activeThreads, archiveThread, botMessageIn, channel, deleteMessage, editMessage, post }) {
		const first = yield* botMessageIn("401", "first");
		const second = yield* botMessageIn("401", "second");
		yield* archiveThread("401", "2026-04-01T00:00:00.000000+00:00");

		yield* outcomes([
			["an edit", () => editMessage("401", first, "changed"), { code: 50_083, message: "Thread is archived", refused: 400 }],
			["a delete", () => deleteMessage("401", second), "deleted"],
		]);

		yield* post("401", "back again");

		yield* outcomes([
			["active threads", () => activeThreads(), expect.objectContaining({ threads: [expect.objectContaining({ id: "401" })] })],
			["the thread", () => channel("401"), expect.objectContaining({ "thread_metadata": expect.objectContaining({ archived: false }) })],
			["an edit now", () => editMessage("401", first, "changed"), "changed"],
		]);
	},
);
