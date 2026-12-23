import { Config, ConfigProvider, Context, type Duration, Effect, Layer, Queue, Redacted } from "effect";
import { FetchHttpClient } from "effect/http";
import { fakeDiscord } from "@shivaedev/test-kits/discord/fake.ts";
import type { FakeHttpHold } from "@shivaedev/test-story/server/fakeHttpService.ts";
import { logRecorder } from "@shivaedev/test-story/server/logRecorder.ts";
import { spanRecorder } from "@shivaedev/test-story/server/spanRecorder.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { DiscordConfig } from "#DiscordConfig.ts";
import { DiscordToken } from "#DiscordToken.ts";
import { GatewayTransport } from "#GatewayTransport.ts";
import { DiscordGateway } from "#gateway/service.ts";
import type { GatewayDispatch } from "#gatewayProtocol.ts";
import { DiscordRest } from "#rest/service.ts";
import { gatewayVerbs } from "#test/gatewayVerbs.ts";
import { restVerbs } from "#test/restVerbs.ts";

export const discord = storyKit({
	clock: "test",
	*create() {
		const fake = yield* fakeDiscord();
		const events = yield* Queue.unbounded<GatewayDispatch>();
		const tokenless = Layer.mergeAll(
			FetchHttpClient.layer,
			Layer.succeed(DiscordConfig)({ apiUrl: fake.server.url, gatewayUrl: "wss://gateway.discord.test", intents: 513 }),
			Layer.succeed(GatewayTransport)(fake.gateway.transport),
		);
		const dependencies = Layer.merge(tokenless, DiscordToken.layer(Config.succeed(Redacted.make("story-discord-token"))));
		const recording = yield* spanRecorder;
		const context = yield* Layer.build(
			Layer.mergeAll(DiscordGateway.layer.pipe(Layer.provideMerge(DiscordRest.layer)), recording.layer).pipe(Layer.provide(dependencies)),
		);
		const silence: { hold?: FakeHttpHold } = {};
		const answering: { takes?: Duration.Input } = {};
		const logs = yield* logRecorder;
		function restFromEnvironment(variables: Record<string, string>, token?: Config.Config<Redacted.Redacted<string>>) {
			return Layer.build(
				Layer.fresh(
					DiscordRest.layer.pipe(
						Layer.provide(Layer.merge(tokenless, DiscordToken.layer(token))),
						Layer.provide(ConfigProvider.layer(ConfigProvider.fromEnvRecord(variables))),
					),
				),
			).pipe(Effect.map((built) => Context.get(built, DiscordRest)));
		}
		return {
			...fake,
			answering,
			context,
			events,
			gatewayClient: Context.get(context, DiscordGateway),
			logs,
			recording,
			restFromEnvironment,
			silence,
		};
	},
	name: "Discord bot",
	stages: ["provider"],
	verbs: (engine, story) => ({
		...gatewayVerbs(engine, story.tell),
		...restVerbs(engine, story.tell),
		spanAttributeValues: () => engine.recording.attributeValues(),
		spanPaths: () => engine.recording.paths(),
	}),
});

export const slowAnswers = discord.trait("provider", "the bot works two minutes on each message", ({ answering }) =>
	Effect.sync(() => {
		answering.takes = "2 minutes";
	}),
);

export const rateLimited = discord.trait("provider", "Discord rate limits the next message for two seconds", ({ server }) =>
	server.scriptFault("create", { kind: "status", reply: { body: { global: false, "retry_after": 2 }, status: 429 } }),
);

export const bucketExhausted = discord.trait("provider", "Discord reports an exhausted message bucket", ({ server }) =>
	server.scriptFault("create", {
		kind: "status",
		reply: {
			body: { "channel_id": "111", content: "earlier", id: "999" },
			headers: { "x-ratelimit-bucket": "messages", "x-ratelimit-remaining": "0", "x-ratelimit-reset-after": "2" },
		},
	}),
);

export const continuouslyLimited = discord.trait("provider", "Discord keeps this channel globally rate limited", ({ server }) =>
	server.scriptFault(
		"create",
		{ kind: "status", reply: { body: { global: true, "retry_after": 2 }, status: 429 } },
		{ params: { channel: "111" }, repeat: true },
	),
);

export const silentMessage = discord.trait("provider", "Discord receives the next message but never answers it", function* ({ server, silence }) {
	silence.hold = yield* server.hold("create", { once: true });
});

// Discord reports per-field failures as a nested tree; this one outgrows the shared 2 KiB excerpt.
const fieldErrors = Object.fromEntries(
	Array.from({ length: 40 }, (_, index) => [
		`embeds.${index}`,
		{ description: { _errors: [{ code: "BASE_TYPE_MAX_LENGTH", message: "Must be 4096 or fewer in length." }] } },
	]),
);

export const invalidEdit = discord.trait("provider", "Discord rejects the next edit with a field error for each of its 40 embeds", ({ server }) =>
	server.scriptFault("edit", {
		kind: "status",
		reply: { body: { code: 50_035, errors: fieldErrors, message: "Invalid Form Body" }, status: 400 },
	}),
);

export const sharedBucket = discord.trait(
	"provider",
	"Discord counts messages and edits in one bucket, which the next edit empties",
	function* ({ server }) {
		const body = { "channel_id": "111", content: "earlier", id: "999" };
		const bucket = { "x-ratelimit-bucket": "messages", "x-ratelimit-remaining": "1" };
		yield* server.scriptFault("create", { kind: "status", reply: { body, headers: bucket } });
		yield* server.scriptFault("edit", {
			kind: "status",
			reply: { body, headers: { ...bucket, "x-ratelimit-remaining": "0", "x-ratelimit-reset-after": "2" } },
		});
	},
);

export const sessionStartsUsedUp = discord.trait("provider", "Discord reports no session starts left until 45 seconds from now", ({ server }) =>
	server.scriptFault("gatewayBot", {
		kind: "status",
		reply: { body: { "session_start_limit": { "max_concurrency": 1, remaining: 0, "reset_after": 45_000, total: 1000 } } },
	}),
);

const unavailable = { kind: "status", reply: { body: { code: 0, message: "503: Service Unavailable" }, status: 503 } } as const;

export const sessionStartsUnreadable = discord.trait("provider", "Discord answers every session start limit read with 503", ({ server }) =>
	server.scriptFault("gatewayBot", unavailable, { repeat: true }),
);

export const droppedTokenCalls = discord.trait(
	"provider",
	"Discord drops the connection of the next webhook execute and interaction callback",
	function* ({ server }) {
		yield* server.scriptFault("executeWebhook", { kind: "drop" });
		yield* server.scriptFault("interactionCallback", { kind: "drop" });
	},
);

export const cutOffWebhookBody = discord.trait(
	"provider",
	"Discord resets the connection after the headers of the next webhook execute",
	({ server }) => server.scriptFault("executeWebhook", { kind: "reset" }),
);

export const unavailableThenDropped = discord.trait(
	"provider",
	"Discord answers the next message with 503 and drops the connection of the one after it",
	function* ({ server }) {
		yield* server.scriptFault("create", unavailable);
		yield* server.scriptFault("create", { kind: "drop" });
	},
);

export const unreadableHistory = discord.trait(
	"provider",
	"Discord drops the connection of the next history read and answers the one after it with 503",
	function* ({ server }) {
		yield* server.scriptFault("list", { kind: "drop" });
		yield* server.scriptFault("list", unavailable);
	},
);

export const refusedThenDropped = discord.trait(
	"provider",
	"Discord refuses the bot's token for the next message and drops the connection of the one after it",
	function* ({ server }) {
		yield* server.scriptFault("create", { kind: "status", reply: { body: { code: 0, message: "401: Unauthorized" }, status: 401 } });
		yield* server.scriptFault("create", { kind: "drop" });
	},
);
// Measured: the files of #3351.
