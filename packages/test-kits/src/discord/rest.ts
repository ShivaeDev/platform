import { Effect, Schema } from "effect";
import { fakeHttpService } from "@shivaedev/test-story/server/fakeHttpService.ts";
import { discordDirectory } from "#discord/directory.ts";
import { guildRoutes } from "#discord/guildRoutes.ts";
import { botRequest } from "#discord/replies.ts";
import { userRoutes } from "#discord/userRoutes.ts";

const MessageBody = Schema.fromJsonString(Schema.Struct({ content: Schema.String }));

export const discordRest = Effect.fnUntraced(function* () {
	const messages = new Map<string, { "channel_id": string; content: string; id: string }>();
	let nextId = 1000;
	const directory = discordDirectory();
	const server = yield* fakeHttpService({
		routes: {
			...guildRoutes(directory.state),
			...userRoutes(directory.state),
			create: {
				guard: botRequest,
				method: "POST",
				path: "/channels/:channel/messages",
				reply: (request) => {
					const body = Schema.decodeUnknownSync(MessageBody)(request.body.toString());
					nextId += 1;
					const message = { "channel_id": request.params.channel ?? "", content: body.content, id: String(nextId) };
					messages.set(message.id, message);
					return { body: message };
				},
			},
			edit: {
				guard: botRequest,
				method: "PATCH",
				path: "/channels/:channel/messages/:message",
				reply: (request) => {
					const message = messages.get(request.params.message ?? "");
					if (message === undefined || message.channel_id !== request.params.channel) {
						return { status: 404 };
					}
					message.content = Schema.decodeUnknownSync(MessageBody)(request.body.toString()).content;
					return { body: message };
				},
			},
			executeWebhook: {
				method: "POST",
				path: "/webhooks/:app/:token",
				reply: () => ({ body: { code: 10_015, message: "Unknown Webhook" }, status: 404 }),
			},
			gatewayBot: {
				method: "GET",
				path: "/gateway/bot",
				reply: () => ({
					body: {
						"session_start_limit": { "max_concurrency": 1, remaining: 999, "reset_after": 0, total: 1000 },
						shards: 1,
						url: "wss://gateway.discord.test",
					},
				}),
			},
			interactionCallback: {
				method: "POST",
				path: "/interactions/:interaction/:token/callback",
				reply: () => ({ body: { code: 10_062, message: "Unknown interaction" }, status: 404 }),
			},
			list: {
				guard: botRequest,
				method: "GET",
				path: "/channels/:channel/messages",
				reply: (request) => ({ body: [...messages.values()].filter((message) => message.channel_id === request.params.channel) }),
			},
			remove: {
				guard: botRequest,
				method: "DELETE",
				path: "/channels/:channel/messages/:message",
				reply: (request) => {
					messages.delete(request.params.message ?? "");
					return { status: 204 };
				},
			},
		},
	});
	return { ...directory.controls, bot: directory.state.bot, server };
});
