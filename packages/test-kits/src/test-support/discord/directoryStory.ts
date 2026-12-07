import { Effect, Schema } from "effect";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { clientCalls, fakeWithClient } from "#test/discord/fakeClient.ts";

const MemberRoles = Schema.Struct({ roles: Schema.Array(Schema.String) });

export const directoryStory = storyKit({
	create: fakeWithClient,
	inspect: ({ server }) => ({ discord: server.requests.map(({ method, path, status }) => ({ method, path, status })) }),
	name: "Discord directory",
	stages: ["provider"],
	verbs: (engine, story) => {
		engine.server.narrate(story.tell);
		const { call, connect } = clientCalls(engine, story.tell);
		return {
			activeThreads: () => call("GET", "/guilds/222/threads/active"),
			archivedThreads: (query = "") => call("GET", `/channels/111/threads/archived/public${query}`),
			bot: () => call("GET", "/users/@me"),
			botGuilds: (query = "") => call("GET", `/users/@me/guilds${query}`),
			channel: (id: string) => call("GET", `/channels/${id}`),
			connect,
			grantRole: (user: string, role: string) => {
				story.tell(`the bot gives user ${user} role ${role}`);
				return call("PUT", `/guilds/222/members/${user}/roles/${role}`);
			},
			guild: (query = "") => call("GET", `/guilds/222${query}`),
			guildChannels: () => call("GET", "/guilds/222/channels"),
			member: (user: string) => call("GET", `/guilds/222/members/${user}`),
			memberRoles: (user: string) =>
				call("GET", `/guilds/222/members/${user}`).pipe(Effect.map((member) => Schema.decodeUnknownSync(MemberRoles)(member).roles)),
			members: (query = "") => call("GET", `/guilds/222/members${query}`),
			openDirectMessage: (user: string) => {
				story.tell(`the bot opens a direct message with user ${user}`);
				return call("POST", "/users/@me/channels", { "recipient_id": user });
			},
			revokeRole: (user: string, role: string) => {
				story.tell(`the bot takes role ${role} from user ${user}`);
				return call("DELETE", `/guilds/222/members/${user}/roles/${role}`);
			},
			roles: () => call("GET", "/guilds/222/roles"),
			user: (id: string) => call("GET", `/users/${id}`),
		};
	},
});

export const storyGuild = directoryStory.trait("provider", "Discord knows the Story Guild with its channels, roles, members and threads", (fake) =>
	Effect.all([
		fake.addUser({ globalName: "Alice", id: "201", username: "alice" }),
		fake.addUser({ id: "202", username: "bob" }),
		fake.addUser({ id: "203", username: "carol" }),
		fake.addGuild({ id: "222", name: "Story Guild", ownerId: "201" }),
		fake.addChannel({ guild: "222", id: "111", name: "general" }),
		fake.addChannel({ guild: "222", id: "112", name: "announcements", position: 1, type: 5 }),
		fake.addRole({ guild: "222", id: "333", name: "Tester", position: 1 }),
		fake.addRole({ color: 15_158_332, guild: "222", id: "334", name: "Moderator", permissions: "8", position: 2 }),
		fake.addMember({ guild: "222", joinedAt: "2026-01-02T00:00:00.000000+00:00", online: true, roles: ["333"], user: "201" }),
		fake.addMember({ guild: "222", nick: "Bobby", user: "202" }),
		fake.addMember({ guild: "222", user: "203" }),
		fake.addThread({ id: "401", name: "Release walk", parent: "111" }),
		fake.addThread({ archivedAt: "2026-02-01T00:00:00.000000+00:00", id: "402", name: "January retro", parent: "111" }),
		fake.addThread({ archivedAt: "2026-03-01T00:00:00.000000+00:00", id: "403", name: "February retro", parent: "111" }),
	]),
);
