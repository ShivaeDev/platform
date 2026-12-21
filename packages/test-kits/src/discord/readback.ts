import { Effect } from "effect";
import { type DiscordDirectory, memberKey } from "#discord/directory.ts";
import type { DiscordMessage } from "#discord/messages.ts";
import { snowflakeOrder } from "#discord/replies.ts";
import { channelBody, threadBody } from "#discord/shapes.ts";

function unknown(what: string) {
	return Effect.die(new Error(`The fake Discord has no ${what}`));
}

export function discordReadback(directory: DiscordDirectory, messages: ReadonlyMap<string, DiscordMessage>) {
	return {
		messagesIn: (channel: string) =>
			Effect.suspend(() => {
				const sent = [...messages.values()].filter((message) => message.channel_id === channel);
				// An empty answer for a mistyped channel would pass for "nothing was posted".
				return sent.length === 0 && channelBody(directory, channel) === undefined
					? unknown(`channel ${channel}`)
					: Effect.succeed(structuredClone(sent.sort((left, right) => snowflakeOrder(left.id, right.id))));
			}),
		rolesOf: (guild: string, user: string) =>
			Effect.suspend(() => {
				const member = directory.members.get(memberKey(guild, user));
				return member === undefined ? unknown(`member ${user} in guild ${guild}`) : Effect.succeed([...member.roles]);
			}),
		thread: (id: string) =>
			Effect.suspend(() => {
				const thread = directory.threads.get(id);
				return thread === undefined ? unknown(`thread ${id}`) : Effect.succeed(threadBody(directory, thread));
			}),
	};
}
