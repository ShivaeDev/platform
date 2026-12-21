import type { FakeHttpReply, FakeHttpRequest } from "@shivaedev/test-story/server/fakeHttpService.ts";
import { type DiscordDirectory, type DiscordGuildSeed, type DiscordMember, memberKey } from "#discord/directory.ts";
import { botRoute, bounded, discordError, invalidForm, snowflakeOrder } from "#discord/replies.ts";
import { channelBody, guildBody, memberBody, rolesBody, threadBody } from "#discord/shapes.ts";

export function guildRoutes(directory: DiscordDirectory) {
	function withGuild(request: FakeHttpRequest, reply: (guild: DiscordGuildSeed) => FakeHttpReply) {
		const guild = directory.guilds.get(request.params.guild ?? "");
		return guild === undefined ? discordError(404, 10_004, "Unknown Guild") : reply(guild);
	}
	function changeRole(request: FakeHttpRequest, change: (member: DiscordMember, role: string) => void) {
		return withGuild(request, (guild) => {
			const member = directory.members.get(memberKey(guild.id, request.params.user ?? ""));
			const role = directory.roles.get(request.params.role ?? "");
			if (member === undefined) {
				return discordError(404, 10_007, "Unknown Member");
			}
			if (role?.guild !== guild.id) {
				return discordError(404, 10_011, "Unknown Role");
			}
			change(member, role.id);
			return { status: 204 };
		});
	}
	function membersPage(request: FakeHttpRequest, guild: DiscordGuildSeed) {
		const limit = bounded(request.query, "limit", 1, 1000);
		const after = request.query.get("after") ?? "0";
		return limit === undefined
			? invalidForm()
			: {
					body: [...directory.members.values()]
						.filter((member) => member.guild === guild.id && snowflakeOrder(member.user, after) > 0)
						.sort((left, right) => snowflakeOrder(left.user, right.user))
						.slice(0, limit)
						.map((member) => memberBody(directory, member)),
				};
	}
	return {
		activeThreads: botRoute(directory, {
			path: "/guilds/:guild/threads/active",
			reply: (request) =>
				withGuild(request, (guild) => ({
					body: {
						members: [],
						threads: [...directory.threads.values()]
							.filter((thread) => thread.guild === guild.id && thread.archivedAt === undefined)
							.map((thread) => threadBody(directory, thread)),
					},
				})),
		}),
		addMemberRole: botRoute(directory, {
			method: "PUT",
			path: "/guilds/:guild/members/:user/roles/:role",
			reply: (request) =>
				changeRole(request, (member, role) => {
					member.roles = [...member.roles.filter((held) => held !== role), role];
				}),
		}),
		guild: botRoute(directory, {
			path: "/guilds/:guild",
			reply: (request) => withGuild(request, (guild) => ({ body: guildBody(directory, guild, request.query.get("with_counts") === "true") })),
		}),
		guildChannels: botRoute(directory, {
			path: "/guilds/:guild/channels",
			reply: (request) =>
				withGuild(request, (guild) => ({
					body: [...directory.channels.values()].filter((channel) => channel.guild === guild.id).map(({ id }) => channelBody(directory, id)),
				})),
		}),
		guildRoles: botRoute(directory, {
			path: "/guilds/:guild/roles",
			reply: (request) => withGuild(request, (guild) => ({ body: rolesBody(directory, guild.id) })),
		}),
		member: botRoute(directory, {
			path: "/guilds/:guild/members/:user",
			reply: (request) =>
				withGuild(request, (guild) => {
					const member = directory.members.get(memberKey(guild.id, request.params.user ?? ""));
					return member === undefined ? discordError(404, 10_007, "Unknown Member") : { body: memberBody(directory, member) };
				}),
		}),
		members: botRoute(directory, { path: "/guilds/:guild/members", reply: (request) => withGuild(request, (guild) => membersPage(request, guild)) }),
		removeMemberRole: botRoute(directory, {
			method: "DELETE",
			path: "/guilds/:guild/members/:user/roles/:role",
			reply: (request) =>
				changeRole(request, (member, role) => {
					member.roles = member.roles.filter((held) => held !== role);
				}),
		}),
	};
}
