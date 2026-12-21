import { Effect, Option, Schema } from "effect";
import type { FakeHttpReply, FakeHttpRequest, FakeHttpRoute } from "@shivaedev/test-story/server/fakeHttpService.ts";
import { type DiscordDirectory, memberKey } from "#discord/directory.ts";
import { EPHEMERAL, isReply, LOADING, type MessageFields, messageFields } from "#discord/messageBody.ts";
import type { DiscordMessage, discordMessages } from "#discord/messages.ts";
import { discordError, invalidForm } from "#discord/replies.ts";
import { memberBody } from "#discord/shapes.ts";

export interface DiscordInteractionSeed {
	readonly channel: string;
	readonly data?: unknown;
	readonly guild?: string;
	readonly message?: string;
	readonly type?: number;
	readonly user: string;
}

interface Interaction {
	acknowledged: boolean;
	readonly channel: string;
	readonly id: string;
	readonly message: DiscordMessage | undefined;
	original: DiscordMessage | undefined;
	readonly token: string;
}

const Callback = Schema.fromJsonString(Schema.Struct({ data: Schema.optionalKey(Schema.Unknown), type: Schema.Number }));
const UNKNOWN_WEBHOOK = discordError(404, 10_015, "Unknown Webhook");

function invoker(directory: DiscordDirectory, seed: DiscordInteractionSeed) {
	const member = seed.guild === undefined ? undefined : directory.members.get(memberKey(seed.guild, seed.user));
	const guild = seed.guild === undefined ? {} : { "guild_id": seed.guild };
	return member === undefined ? { ...guild, user: directory.users.get(seed.user) } : { ...guild, member: memberBody(directory, member) };
}

export function discordInteractions(directory: DiscordDirectory, store: ReturnType<typeof discordMessages>) {
	const interactions = new Map<string, Interaction>();
	let nextInteraction = 700;
	function byToken(request: FakeHttpRequest) {
		const interaction = [...interactions.values()].find(({ token }) => token === request.params.token);
		return request.params.app === directory.bot.id ? interaction : undefined;
	}
	function original(interaction: Interaction, type: number, fields: MessageFields): FakeHttpReply {
		const deferred = { flags: LOADING | ((fields.flags ?? 0) & EPHEMERAL) };
		const created = store.create(interaction.channel, directory.bot.id, type === 5 ? deferred : fields, {
			"interaction_metadata": { id: interaction.id, type: 2 },
		});
		if (!store.isMessage(created)) {
			return created;
		}
		interaction.original = created;
		return { body: created };
	}
	function component(interaction: Interaction, type: number, fields: MessageFields): FakeHttpReply {
		interaction.original = interaction.message;
		if (interaction.message === undefined) {
			return invalidForm();
		}
		return type === 7 ? store.edit(interaction.message, fields) : { status: 204 };
	}
	function respond(interaction: Interaction, type: number, data: unknown): FakeHttpReply {
		const fields = messageFields(JSON.stringify(data ?? {}), type === 4);
		if (isReply(fields)) {
			return fields;
		}
		if (type === 4 || type === 5) {
			return original(interaction, type, fields);
		}
		if (type === 6 || type === 7) {
			return component(interaction, type, fields);
		}
		return type === 1 || type === 9 ? { status: 204 } : invalidForm();
	}
	function acknowledge(interaction: Interaction | undefined, request: FakeHttpRequest): FakeHttpReply {
		const callback = Schema.decodeUnknownOption(Callback)(request.body.toString());
		if (interaction === undefined || interaction.token !== request.params.token) {
			return discordError(404, 10_062, "Unknown interaction");
		}
		if (interaction.acknowledged) {
			return discordError(400, 40_060, "Interaction has already been acknowledged.");
		}
		if (Option.isNone(callback)) {
			return invalidForm();
		}
		const answer = respond(interaction, callback.value.type, callback.value.data);
		interaction.acknowledged = (answer.status ?? 200) < 300;
		return interaction.acknowledged ? { status: 204 } : answer;
	}
	const routes = {
		editOriginal: {
			method: "PATCH",
			path: "/webhooks/:app/:token/messages/@original",
			reply: (request) => {
				const interaction = byToken(request);
				const fields = messageFields(request.body.toString(), false);
				if (interaction === undefined) {
					return UNKNOWN_WEBHOOK;
				}
				if (interaction.original === undefined) {
					return discordError(404, 10_008, "Unknown Message");
				}
				return isReply(fields) ? fields : store.edit(interaction.original, fields);
			},
		},
		executeWebhook: {
			method: "POST",
			path: "/webhooks/:app/:token",
			reply: (request) => {
				const interaction = byToken(request);
				const fields = messageFields(request.body.toString(), true);
				if (interaction?.acknowledged !== true) {
					return UNKNOWN_WEBHOOK;
				}
				return isReply(fields) ? fields : store.post(interaction.channel, directory.bot.id, fields);
			},
		},
		interactionCallback: {
			method: "POST",
			path: "/interactions/:interaction/:token/callback",
			reply: (request) => acknowledge(interactions.get(request.params.interaction ?? ""), request),
		},
	} satisfies Record<string, FakeHttpRoute>;
	function register(seed: DiscordInteractionSeed) {
		return Effect.sync(() => {
			nextInteraction += 1;
			const id = String(nextInteraction);
			const message = seed.message === undefined ? undefined : store.messages.get(seed.message);
			interactions.set(id, { acknowledged: false, channel: seed.channel, id, message, original: undefined, token: `interaction-token-${id}` });
			return {
				"application_id": directory.bot.id,
				"channel_id": seed.channel,
				data: seed.data,
				id,
				token: `interaction-token-${id}`,
				type: seed.type ?? 2,
				version: 1,
				...invoker(directory, seed),
				...(message === undefined ? {} : { message }),
			};
		});
	}
	return { register, routes };
}
