import { type DiscordDirectory, type DiscordGuildSeed, type DiscordMember, type DiscordThreadSeed, SEED_TIME } from "#discord/directory.ts";

export function rolesBody(directory: DiscordDirectory, guild: string) {
	return [...directory.roles.values()]
		.filter((role) => role.guild === guild)
		.map((role) => ({
			color: role.color ?? 0,
			hoist: false,
			id: role.id,
			managed: false,
			mentionable: false,
			name: role.name,
			permissions: role.permissions ?? "0",
			position: role.position ?? 0,
		}));
}

export function guildBody(directory: DiscordDirectory, guild: DiscordGuildSeed, counts: boolean) {
	const joined = [...directory.members.values()].filter((member) => member.guild === guild.id);
	return {
		features: [],
		icon: null,
		id: guild.id,
		name: guild.name,
		"owner_id": guild.ownerId ?? directory.bot.id,
		roles: rolesBody(directory, guild.id),
		...(counts ? { "approximate_member_count": joined.length, "approximate_presence_count": joined.filter(({ online }) => online).length } : {}),
	};
}

export function memberBody(directory: DiscordDirectory, member: DiscordMember) {
	return { deaf: false, "joined_at": member.joinedAt, mute: false, nick: member.nick, roles: member.roles, user: directory.users.get(member.user) };
}

export function threadBody(directory: DiscordDirectory, thread: DiscordThreadSeed & { readonly guild: string | undefined }) {
	return {
		"guild_id": thread.guild,
		id: thread.id,
		name: thread.name,
		"owner_id": thread.ownerId ?? directory.bot.id,
		"parent_id": thread.parent,
		"thread_metadata": {
			"archive_timestamp": thread.archivedAt ?? SEED_TIME,
			archived: thread.archivedAt !== undefined,
			"auto_archive_duration": 1440,
			locked: false,
		},
		type: 11,
	};
}

export function channelBody(directory: DiscordDirectory, id: string) {
	const thread = directory.threads.get(id);
	if (thread !== undefined) {
		return threadBody(directory, thread);
	}
	const recipient = [...directory.directMessages].find(([, dm]) => dm === id)?.[0];
	if (recipient !== undefined) {
		return { id, "last_message_id": null, recipients: [directory.users.get(recipient)], type: 1 };
	}
	const channel = directory.channels.get(id);
	return (
		channel && {
			"guild_id": channel.guild,
			id: channel.id,
			name: channel.name,
			"parent_id": channel.parent ?? null,
			position: channel.position ?? 0,
			type: channel.type ?? 0,
		}
	);
}
