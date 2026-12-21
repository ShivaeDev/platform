import { Effect } from "effect";
import type { FakeHttpReply, FakeHttpRequest } from "@shivaedev/test-story/server/fakeHttpService.ts";
import { blankMessage } from "#discord/blankMessage.ts";
import type { DiscordDirectory, DiscordUser } from "#discord/directory.ts";
import { richEmbeds } from "#discord/embeds.ts";
import { EPHEMERAL, isReply, LOADING, type MessageFields, messageFields } from "#discord/messageBody.ts";
import { type MessageMoment, messageClock, type SentMoment } from "#discord/messageClock.ts";
import { messagePage } from "#discord/messagePage.ts";
import { botRoute, discordError, invalidForm } from "#discord/replies.ts";
import { unarchive } from "#discord/unarchive.ts";

export interface DiscordMessageSeed extends MessageMoment {
	readonly attachments?: readonly { readonly filename: string; readonly size?: number; readonly url: string }[];
	readonly author: string;
	readonly channel: string;
	readonly content?: string;
	readonly reactions?: readonly { readonly count: number; readonly emoji: string }[];
	readonly type?: number;
	readonly webhookId?: string;
}

export type DiscordMessage = Record<string, unknown> & {
	readonly author: DiscordUser | undefined;
	readonly "channel_id": string;
	flags: number;
	readonly id: string;
};

export function discordMessages(directory: DiscordDirectory) {
	const messages = new Map<string, DiscordMessage>();
	const clock = messageClock((id) => messages.has(id));
	function apply(message: DiscordMessage, fields: MessageFields) {
		Object.assign(
			message,
			fields.content === undefined ? {} : { content: fields.content },
			fields.embeds === undefined ? {} : { embeds: richEmbeds(fields.embeds) },
			fields.components === undefined ? {} : { components: fields.components },
		);
		// An edit cannot change whether a reply is private.
		message.flags = ((fields.flags ?? message.flags) & ~(LOADING | EPHEMERAL)) | (message.flags & EPHEMERAL);
		return message;
	}
	function insert(channel: string, author: string, fields: MessageFields, extra: Record<string, unknown> & SentMoment, referenced?: DiscordMessage) {
		const message: DiscordMessage = {
			...blankMessage(),
			author: directory.users.get(author),
			"channel_id": channel,
			type: referenced === undefined ? 0 : 19,
			...(referenced === undefined
				? {}
				: { "message_reference": { "channel_id": referenced.channel_id, "message_id": referenced.id }, "referenced_message": referenced }),
			...extra,
		};
		messages.set(message.id, apply(message, fields));
		message.flags = fields.flags ?? 0;
		return message;
	}
	function create(channel: string, author: string, fields: MessageFields, extra: Record<string, unknown> = {}): DiscordMessage | FakeHttpReply {
		const reference = fields.messageReference;
		const referenced = reference === undefined ? undefined : messages.get(reference.messageId);
		if (reference !== undefined && referenced === undefined && reference.failIfNotExists !== false) {
			return invalidForm();
		}
		return insert(channel, author, fields, { ...extra, ...clock.next() }, referenced);
	}
	function isMessage(created: DiscordMessage | FakeHttpReply): created is DiscordMessage {
		return "channel_id" in created;
	}
	function post(channel: string, author: string, fields: MessageFields): FakeHttpReply {
		const created = create(channel, author, fields);
		return isMessage(created) ? { body: created } : created;
	}
	function edit(message: DiscordMessage, fields: MessageFields) {
		return { body: apply(Object.assign(message, { "edited_timestamp": clock.next().timestamp }), fields) };
	}
	function found(request: FakeHttpRequest) {
		const message = messages.get(request.params.message ?? "");
		return message?.channel_id === request.params.channel ? message : undefined;
	}
	const routes = {
		create: botRoute(directory, {
			method: "POST",
			path: "/channels/:channel/messages",
			reply: (request) => {
				const channel = request.params.channel ?? "";
				const recipient = [...directory.directMessages].find(([, dm]) => dm === channel)?.[0];
				if (recipient !== undefined && directory.closedDirectMessages.has(recipient)) {
					return discordError(403, 50_007, "Cannot send messages to this user");
				}
				const fields = messageFields(request.body.toString(), true);
				if (isReply(fields)) {
					return fields;
				}
				unarchive(directory, channel);
				return post(channel, directory.bot.id, fields);
			},
		}),
		edit: botRoute(directory, {
			method: "PATCH",
			path: "/channels/:channel/messages/:message",
			reply: (request) => {
				const message = found(request);
				const fields = messageFields(request.body.toString(), false);
				if (message === undefined) {
					return discordError(404, 10_008, "Unknown Message");
				}
				if (message.author?.id !== directory.bot.id) {
					return discordError(403, 50_005, "Cannot edit a message authored by another user");
				}
				if (directory.threads.get(message.channel_id)?.archivedAt !== undefined) {
					return discordError(400, 50_083, "Thread is archived");
				}
				return isReply(fields) ? fields : edit(message, fields);
			},
		}),
		list: botRoute(directory, { path: "/channels/:channel/messages", reply: (request) => messagePage(messages.values(), request) }),
		remove: botRoute(directory, {
			method: "DELETE",
			path: "/channels/:channel/messages/:message",
			reply: (request) => {
				const message = found(request);
				return message !== undefined && messages.delete(message.id) ? { status: 204 } : discordError(404, 10_008, "Unknown Message");
			},
		}),
	};
	return {
		addMessage: (seed: DiscordMessageSeed) =>
			Effect.map(clock.seeded(seed), (moment) => {
				const reactions = (seed.reactions ?? []).map(({ count, emoji }) => ({ count, emoji: { id: null, name: emoji }, me: false }));
				const attachments = (seed.attachments ?? []).map((attachment, index) => ({ id: String(900 + index), size: 0, ...attachment }));
				return insert(
					seed.channel,
					seed.author,
					{ content: seed.content ?? "" },
					{
						...moment,
						attachments,
						...(reactions.length > 0 ? { reactions } : {}),
						...(seed.type === undefined ? {} : { type: seed.type }),
						...(seed.webhookId === undefined ? {} : { "webhook_id": seed.webhookId }),
					},
				);
			}),
		create,
		edit,
		isMessage,
		messages,
		post,
		routes,
	};
}
