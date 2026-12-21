import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { directoryStory, storyGuild } from "#test/discord/directoryStory.ts";

const alice = { avatar: null, discriminator: "0", "global_name": "Alice", id: "201", username: "alice" };
const bob = { avatar: null, discriminator: "0", "global_name": null, id: "202", username: "bob" };
const carol = { avatar: null, discriminator: "0", "global_name": null, id: "203", username: "carol" };
const botUser = { avatar: null, bot: true, discriminator: "0", "global_name": null, id: "100", username: "story-bot" };
const tester = { color: 0, hoist: false, id: "333", managed: false, mentionable: false, name: "Tester", permissions: "0", position: 1 };
const moderator = {
	color: 15_158_332,
	hoist: false,
	id: "334",
	managed: false,
	mentionable: false,
	name: "Moderator",
	permissions: "8",
	position: 2,
};
const general = { "guild_id": "222", id: "111", name: "general", "parent_id": null, position: 0, type: 0 };
const announcements = { "guild_id": "222", id: "112", name: "announcements", "parent_id": null, position: 1, type: 5 };
function thread(id: string, name: string, archivedAt?: string) {
	return {
		"guild_id": "222",
		id,
		name,
		"owner_id": id === "401" ? "202" : "100",
		"parent_id": "111",
		"thread_metadata": {
			"archive_timestamp": archivedAt ?? "2026-01-01T00:00:00.000000+00:00",
			archived: archivedAt !== undefined,
			"auto_archive_duration": 1440,
			locked: false,
		},
		type: 11,
	};
}

directoryStory.it("the gateway's READY names the bot user that GET /users/@me returns", [], function* ({ bot, connect }) {
	yield* outcomes([
		["READY", () => connect(), { "resume_gateway_url": "wss://resume.discord.test", "session_id": "session-1", user: botUser }],
		["current user", () => bot(), botUser],
	]);
});

directoryStory.it("a guild reads with approximate counts only when asked", [storyGuild], function* ({ guild }) {
	const plain = { features: [], icon: null, id: "222", name: "Story Guild", "owner_id": "201", roles: [tester, moderator] };

	yield* outcomes([
		["without counts", () => guild(), plain],
		["with counts", () => guild("?with_counts=true"), { ...plain, "approximate_member_count": 3, "approximate_presence_count": 1 }],
	]);
});

directoryStory.it("guild members page by user id after the given one", [storyGuild], function* ({ member, members }) {
	const aliceMember = { deaf: false, "joined_at": "2026-01-02T00:00:00.000000+00:00", mute: false, nick: null, roles: ["333"], user: alice };
	const bobMember = { deaf: false, "joined_at": "2026-01-01T00:00:00.000000+00:00", mute: false, nick: "Bobby", roles: [], user: bob };
	const carolMember = { deaf: false, "joined_at": "2026-01-01T00:00:00.000000+00:00", mute: false, nick: null, roles: [], user: carol };

	yield* outcomes([
		["default page of one", () => members(), [aliceMember]],
		["first page of two", () => members("?limit=2"), [aliceMember, bobMember]],
		["page after bob", () => members("?limit=2&after=202"), [carolMember]],
		["one member", () => member("202"), bobMember],
		["a user outside the guild", () => member("999"), { code: 10_007, message: "Unknown Member", refused: 404 }],
	]);
});

directoryStory.it("a guild lists its channels and roles, and each channel reads by id", [storyGuild], function* ({ channel, guildChannels, roles }) {
	yield* outcomes([
		["guild channels", () => guildChannels(), [general, announcements]],
		["guild roles", () => roles(), [tester, moderator]],
		["one channel", () => channel("112"), announcements],
		["a thread as a channel", () => channel("401"), thread("401", "Release walk")],
		["an unknown channel", () => channel("999"), { code: 10_003, message: "Unknown Channel", refused: 404 }],
	]);
});

directoryStory.it(
	"active threads list by guild and archived public threads page newest first before a timestamp",
	[storyGuild],
	function* ({ activeThreads, archivedThreads }) {
		const february = thread("403", "February retro", "2026-03-01T00:00:00.000000+00:00");
		const january = thread("402", "January retro", "2026-02-01T00:00:00.000000+00:00");

		yield* outcomes([
			["active threads", () => activeThreads(), { members: [], threads: [thread("401", "Release walk")] }],
			["archived threads", () => archivedThreads(), { "has_more": false, members: [], threads: [february, january] }],
			["first archived page", () => archivedThreads("?limit=1"), { "has_more": true, members: [], threads: [february] }],
			["a page that holds the rest", () => archivedThreads("?limit=2"), { "has_more": false, members: [], threads: [february, january] }],
			["archived before March", () => archivedThreads("?before=2026-03-01T00:00:00.000Z"), { "has_more": false, members: [], threads: [january] }],
		]);
	},
);

directoryStory.it("users read by id, and the bot lists the guilds it is in", [storyGuild], function* ({ botGuilds, user }) {
	yield* outcomes([
		["a user", () => user("201"), alice],
		["an unknown user", () => user("999"), { code: 10_013, message: "Unknown User", refused: 404 }],
		["bot guilds", () => botGuilds(), [{ features: [], icon: null, id: "222", name: "Story Guild", owner: false, permissions: "0" }]],
		["bot guilds after the last", () => botGuilds("?after=222"), []],
	]);
});

directoryStory.it("opening a direct message twice returns the same DM channel", [storyGuild], function* ({ channel, openDirectMessage }) {
	const dm = { id: "501", "last_message_id": null, recipients: [alice], type: 1 };
	expect(yield* openDirectMessage("201")).toStrictEqual(dm);

	yield* outcomes([
		["second open", () => openDirectMessage("201"), dm],
		["the DM as a channel", () => channel("501"), dm],
		["an unknown recipient", () => openDirectMessage("999"), { code: 10_013, message: "Unknown User", refused: 404 }],
	]);
});

directoryStory.it("granting and revoking a role changes the member's roles", [storyGuild], function* ({ grantRole, memberRoles, revokeRole }) {
	yield* grantRole("202", "334");
	expect(yield* memberRoles("202")).toStrictEqual(["334"]);

	yield* revokeRole("202", "334");

	yield* outcomes([
		["roles after revoking", () => memberRoles("202"), []],
		["an unknown role", () => grantRole("202", "999"), { code: 10_011, message: "Unknown Role", refused: 404 }],
		["a user outside the guild", () => grantRole("999", "333"), { code: 10_007, message: "Unknown Member", refused: 404 }],
	]);
});
