import { Effect } from "effect";

export interface DiscordUser {
	readonly avatar: string | null;
	readonly bot?: boolean;
	readonly discriminator: string;
	readonly "global_name": string | null;
	readonly id: string;
	readonly username: string;
}

export interface DiscordGuildSeed {
	readonly id: string;
	readonly name: string;
	readonly ownerId?: string;
}

export interface DiscordChannelSeed {
	readonly guild?: string;
	readonly id: string;
	readonly name: string;
	readonly parent?: string;
	readonly position?: number;
	readonly type?: number;
}

export interface DiscordRoleSeed {
	readonly color?: number;
	readonly guild: string;
	readonly id: string;
	readonly name: string;
	readonly permissions?: string;
	readonly position?: number;
}

export interface DiscordMemberSeed {
	readonly guild: string;
	readonly joinedAt?: string;
	readonly nick?: string;
	readonly online?: boolean;
	readonly roles?: readonly string[];
	readonly user: string;
}

export interface DiscordThreadSeed {
	readonly archivedAt?: string;
	readonly id: string;
	readonly name: string;
	readonly ownerId?: string;
	readonly parent: string;
}

export interface DiscordMember {
	readonly guild: string;
	readonly joinedAt: string;
	readonly nick: string | null;
	readonly online: boolean;
	roles: readonly string[];
	readonly user: string;
}

export const SEED_TIME = "2026-01-01T00:00:00.000000+00:00";

export function memberKey(guild: string, user: string) {
	return `${guild}/${user}`;
}

export function discordDirectory() {
	const bot: DiscordUser = { avatar: null, bot: true, discriminator: "0", "global_name": null, id: "100", username: "story-bot" };
	const state = {
		bot,
		channels: new Map<string, DiscordChannelSeed>(),
		closedDirectMessages: new Set<string>(),
		directMessages: new Map<string, string>(),
		guilds: new Map<string, DiscordGuildSeed>(),
		members: new Map<string, DiscordMember>(),
		roles: new Map<string, DiscordRoleSeed>(),
		threads: new Map<string, DiscordThreadSeed & { readonly guild: string | undefined }>(),
		tokens: new Set(["story-discord-token"]),
		users: new Map<string, DiscordUser>([[bot.id, bot]]),
	};
	const controls = {
		acceptToken: (token: string) => Effect.sync(() => void state.tokens.add(token)),
		addChannel: (channel: DiscordChannelSeed) => Effect.sync(() => void state.channels.set(channel.id, channel)),
		addGuild: (guild: DiscordGuildSeed) => Effect.sync(() => void state.guilds.set(guild.id, guild)),
		addMember: (member: DiscordMemberSeed) =>
			Effect.sync(() => {
				state.members.set(memberKey(member.guild, member.user), {
					guild: member.guild,
					joinedAt: member.joinedAt ?? SEED_TIME,
					nick: member.nick ?? null,
					online: member.online ?? false,
					roles: [...(member.roles ?? [])],
					user: member.user,
				});
			}),
		addRole: (role: DiscordRoleSeed) => Effect.sync(() => void state.roles.set(role.id, role)),
		addThread: (thread: DiscordThreadSeed) =>
			Effect.sync(() => void state.threads.set(thread.id, { ...thread, guild: state.channels.get(thread.parent)?.guild })),
		addUser: (user: { readonly bot?: boolean; readonly globalName?: string; readonly id: string; readonly username: string }) =>
			Effect.sync(() => {
				state.users.set(user.id, {
					avatar: null,
					...(user.bot === undefined ? {} : { bot: user.bot }),
					discriminator: "0",
					"global_name": user.globalName ?? null,
					id: user.id,
					username: user.username,
				});
			}),
		archiveThread: (id: string, archivedAt: string) =>
			Effect.suspend(() => {
				const thread = state.threads.get(id);
				if (thread === undefined) {
					return Effect.die(new Error(`The fake Discord has no thread ${id}`));
				}
				state.threads.set(id, { ...thread, archivedAt });
				return Effect.void;
			}),
		refuseDirectMessages: (user: string) =>
			Effect.sync(() => {
				state.closedDirectMessages.add(user);
				return { lift: Effect.sync(() => void state.closedDirectMessages.delete(user)) };
			}),
	};
	return { controls, state };
}

export type DiscordDirectory = ReturnType<typeof discordDirectory>["state"];
