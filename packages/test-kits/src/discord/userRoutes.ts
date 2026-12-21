import { Schema } from "effect";
import type { FakeHttpRequest } from "@shivaedev/test-story/server/fakeHttpService.ts";
import { type DiscordDirectory, SEED_TIME } from "#discord/directory.ts";
import { botRoute, bounded, discordError, invalidForm, snowflakeOrder } from "#discord/replies.ts";
import { channelBody, threadBody } from "#discord/shapes.ts";

const DirectMessageRequest = Schema.fromJsonString(
	Schema.Struct({ recipientId: Schema.String }).pipe(Schema.encodeKeys({ recipientId: "recipient_id" })),
);

export function userRoutes(directory: DiscordDirectory) {
	let nextDirectMessage = 500;
	function archivedThreads(request: FakeHttpRequest) {
		const limit = bounded(request.query, "limit", 50, 100);
		const before = Date.parse(request.query.get("before") ?? "9999-12-31T00:00:00Z");
		const archived = [...directory.threads.values()]
			.filter((thread) => thread.parent === request.params.channel && thread.archivedAt !== undefined)
			.filter((thread) => Date.parse(thread.archivedAt ?? SEED_TIME) < before)
			.sort((left, right) => Date.parse(right.archivedAt ?? SEED_TIME) - Date.parse(left.archivedAt ?? SEED_TIME));
		return limit === undefined
			? invalidForm()
			: {
					body: {
						"has_more": archived.length > limit,
						members: [],
						threads: archived.slice(0, limit).map((thread) => threadBody(directory, thread)),
					},
				};
	}
	function openDirectMessage(request: FakeHttpRequest) {
		const recipient = Schema.decodeUnknownOption(DirectMessageRequest)(request.body.toString());
		if (recipient._tag === "None") {
			return invalidForm();
		}
		const id = recipient.value.recipientId;
		if (!/^\d+$/u.test(id)) {
			const errors = { "recipient_id": { "_errors": [{ code: "NUMBER_TYPE_COERCE", message: `Value "${id}" is not snowflake.` }] } };
			return { body: { code: 50_035, errors, message: "Invalid Form Body" }, status: 400 };
		}
		if (!directory.users.has(id)) {
			return discordError(404, 10_013, "Unknown User");
		}
		if (!directory.directMessages.has(id)) {
			nextDirectMessage += 1;
			directory.directMessages.set(id, String(nextDirectMessage));
		}
		return { body: channelBody(directory, directory.directMessages.get(id) ?? "") };
	}
	function botGuilds(request: FakeHttpRequest) {
		const limit = bounded(request.query, "limit", 200, 200);
		const after = request.query.get("after") ?? "0";
		return limit === undefined
			? invalidForm()
			: {
					body: [...directory.guilds.values()]
						.filter((guild) => snowflakeOrder(guild.id, after) > 0)
						.sort((left, right) => snowflakeOrder(left.id, right.id))
						.slice(0, limit)
						.map((guild) => ({
							features: [],
							icon: null,
							id: guild.id,
							name: guild.name,
							owner: guild.ownerId === directory.bot.id,
							permissions: "0",
						})),
				};
	}
	return {
		archivedThreads: botRoute(directory, { path: "/channels/:channel/threads/archived/public", reply: archivedThreads }),
		botGuilds: botRoute(directory, { path: "/users/@me/guilds", reply: botGuilds }),
		channel: botRoute(directory, {
			path: "/channels/:channel",
			reply: (request) => {
				const body = channelBody(directory, request.params.channel ?? "");
				return body === undefined ? discordError(404, 10_003, "Unknown Channel") : { body };
			},
		}),
		currentUser: botRoute(directory, { path: "/users/@me", reply: () => ({ body: directory.bot }) }),
		openDirectMessage: botRoute(directory, { method: "POST", path: "/users/@me/channels", reply: openDirectMessage }),
		user: botRoute(directory, {
			path: "/users/:user",
			reply: (request) => {
				const user = directory.users.get(request.params.user ?? "");
				return user === undefined ? discordError(404, 10_013, "Unknown User") : { body: user };
			},
		}),
	};
}
