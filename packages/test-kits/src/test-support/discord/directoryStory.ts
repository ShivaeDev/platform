import { Effect, Schema } from "effect";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { clientCalls, fakeWithClient } from "#test/discord/fakeClient.ts";

const MemberRoles = Schema.Struct({ roles: Schema.Array(Schema.String) });
const Sent = Schema.Struct({ content: Schema.String });
const History = Schema.Array(Sent);

// A refusal reads back as its status and code; anything Discord accepted reads back as the content it holds.
function sentOrRefused(answer: unknown) {
	const sent = Schema.decodeUnknownOption(Sent)(answer);
	if (sent._tag === "Some") {
		return sent.value.content;
	}
	const history = Schema.decodeUnknownOption(History)(answer);
	return history._tag === "Some" ? history.value.map(({ content }) => content) : answer;
}

export const directoryStory = storyKit({
	create: fakeWithClient,
	inspect: ({ server }) => ({ discord: server.requests.map(({ method, path, status }) => ({ method, path, status })) }),
	name: "Discord directory",
	stages: ["provider"],
	verbs: (engine, story) => {
		engine.server.narrate(story.tell);
		const { call, connect } = clientCalls(engine, story.tell);
		return {
			acceptToken: (token: string) => {
				story.tell(`Discord accepts a second bot token, ${token}`);
				return engine.acceptToken(token);
			},
			activeThreads: () => call("GET", "/guilds/222/threads/active"),
			archivedThreads: (query = "") => call("GET", `/channels/111/threads/archived/public${query}`),
			archiveThread: (id: string, archivedAt: string) => {
				story.tell(`a moderator archives thread ${id}`);
				return engine.archiveThread(id, archivedAt);
			},
			bot: () => call("GET", "/users/@me"),
			botGuilds: (query = "") => call("GET", `/users/@me/guilds${query}`),
			botMessageIn: (channel: string, content: string) => {
				story.tell(`the bot's message ${JSON.stringify(content)} is in channel ${channel}`);
				return Effect.map(engine.addMessage({ author: engine.bot.id, channel, content }), ({ id }) => String(id));
			},
			channel: (id: string) => call("GET", `/channels/${id}`),
			connect,
			deleteMessage: (channel: string, id: string) => {
				story.tell(`the bot deletes message ${id} in channel ${channel}`);
				return call("DELETE", `/channels/${channel}/messages/${id}`).pipe(Effect.map((answer) => answer ?? "deleted"));
			},
			denyChannel: (channel: string) => {
				story.tell(`Discord denies the bot access to channel ${channel}`);
				return engine.denyChannel(channel);
			},
			denyGuild: () => {
				story.tell("Discord denies the bot access to the Story Guild");
				return engine.denyGuild("222");
			},
			denyMemberList: () => {
				story.tell("Discord denies the bot the Story Guild's member list");
				return engine.denyMemberList("222");
			},
			directMessage: (channel: string, content: string) => {
				story.tell(`the bot sends ${JSON.stringify(content)} to DM channel ${channel}`);
				return call("POST", `/channels/${channel}/messages`, { content }).pipe(Effect.map(sentOrRefused));
			},
			editMessage: (channel: string, id: string, content: string) => {
				story.tell(`the bot edits message ${id} in channel ${channel} to ${JSON.stringify(content)}`);
				return call("PATCH", `/channels/${channel}/messages/${id}`, { content }).pipe(Effect.map(sentOrRefused));
			},
			goesDown: () => {
				story.tell("Discord's REST API goes down");
				return engine.outage();
			},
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
			messages: (channel: string) => call("GET", `/channels/${channel}/messages`).pipe(Effect.map(sentOrRefused)),
			messagesIn: (channel: string) => engine.messagesIn(channel),
			openDirectMessage: (user: string) => {
				story.tell(`the bot opens a direct message with user ${user}`);
				return call("POST", "/users/@me/channels", { "recipient_id": user });
			},
			post: (channel: string, content: string) => {
				story.tell(`the bot posts ${JSON.stringify(content)} in channel ${channel}`);
				return call("POST", `/channels/${channel}/messages`, { content }).pipe(Effect.map(sentOrRefused));
			},
			refuseDirectMessages: (user: string) => {
				story.tell(`user ${user} refuses direct messages from the bot`);
				return engine.refuseDirectMessages(user);
			},
			revokeRole: (user: string, role: string) => {
				story.tell(`the bot takes role ${role} from user ${user}`);
				return call("DELETE", `/guilds/222/members/${user}/roles/${role}`);
			},
			roles: () => call("GET", "/guilds/222/roles"),
			rolesOf: (user: string) => engine.rolesOf("222", user),
			statusWith: (token: string, path: string) =>
				Effect.promise(() => fetch(`${engine.server.url}${path}`, { headers: { authorization: `Bot ${token}` } })).pipe(
					Effect.map(({ status }) => status),
				),
			thread: (id: string) => engine.thread(id),
			threadOpens: (id: string, name: string) => {
				story.tell(`a member opens thread ${id}, named ${name}, in channel 111`);
				return engine.addThread({ id, name, parent: "111" });
			},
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
		fake.addThread({ id: "401", name: "Release walk", ownerId: "202", parent: "111" }),
		fake.addThread({ archivedAt: "2026-02-01T00:00:00.000000+00:00", id: "402", name: "January retro", parent: "111" }),
		fake.addThread({ archivedAt: "2026-03-01T00:00:00.000000+00:00", id: "403", name: "February retro", parent: "111" }),
	]),
);
