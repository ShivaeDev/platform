import { Clock, Config, Context, DateTime, Duration, Effect, Fiber, type Redacted, Schema, type Scope } from "effect";
import * as TestClock from "effect/testing/TestClock";
import type { fakeDiscord } from "@shivaedev/test-kits/discord/fake.ts";
import type { FakeHttpHold } from "@shivaedev/test-story/server/fakeHttpService.ts";
import { until } from "@shivaedev/test-story/server/until.ts";
import { passes, untilTimer, type WatchedClock } from "@shivaedev/test-story/server/watchedClock.ts";
import type { DiscordGateway } from "#gateway/service.ts";
import { DiscordRest } from "#rest/service.ts";
import { rendered } from "#test/rendered.ts";

const Message = Schema.Struct({ channelId: Schema.String, content: Schema.String, id: Schema.String }).pipe(
	Schema.encodeKeys({ channelId: "channel_id" }),
);
const decodeMessage = Schema.decodeUnknownEffect(Message);
const decodeHistory = Schema.decodeUnknownEffect(Schema.Array(Message));

type Engine = Effect.Success<ReturnType<typeof fakeDiscord>> & {
	context: Context.Context<Context.Service.Identifier<typeof DiscordRest> | Context.Service.Identifier<typeof DiscordGateway>>;
	restFromEnvironment: (
		variables: Record<string, string>,
		token?: Config.Config<Redacted.Redacted<string>>,
	) => Effect.Effect<typeof DiscordRest.Service, Config.ConfigError, Scope.Scope>;
	silence: { hold?: FakeHttpHold };
};

// Jitter makes the backoff's exact length unknown; it is the only sleep in these stories shorter than the ten-second exchange timeout.
function isWatched(clock: Clock.Clock): clock is WatchedClock {
	return "sleepStarts" in clock;
}

const backoffStarts = Clock.clockWith((clock) =>
	isWatched(clock)
		? until(clock.sleepStarts, (started) => Duration.toMillis(started) < 5000, { name: "a backoff sleep" })
		: Effect.die(new Error('Backoff stories need the kit\'s clock: "test".')),
);

type Failure = Effect.Error<ReturnType<typeof DiscordRest.Service.request>> | Schema.SchemaError;

function failureSeen(error: Failure) {
	return {
		body: "errorBody" in error ? error.errorBody : undefined,
		cause: error._tag === "DiscordTransportError" ? error.cause?.kind : undefined,
		path: "url" in error && error.url !== undefined ? new URL(error.url).pathname : undefined,
		rendered: rendered(error),
		retryAfter: "retryAfter" in error && error.retryAfter !== undefined ? DateTime.formatIso(error.retryAfter) : undefined,
		status: "status" in error ? error.status : undefined,
		tag: error._tag,
	};
}

export function restVerbs(engine: Engine, tell: (line: string) => void) {
	const rest = Context.get(engine.context, DiscordRest);
	const { silence } = engine;
	function call(...parameters: Parameters<typeof rest.request>) {
		return rest.request(...parameters).pipe(Effect.provide(engine.context));
	}
	function fails(...parameters: Parameters<typeof rest.request>) {
		return call(...parameters).pipe(Effect.flip, Effect.map(failureSeen));
	}
	function history() {
		return call("GET", "/channels/111/messages").pipe(Effect.flatMap(decodeHistory));
	}
	function send(content: string, channel = "111") {
		return call("POST", `/channels/${channel}/messages`, { content }).pipe(Effect.flatMap(decodeMessage));
	}
	let pending: Fiber.Fiber<typeof Message.Type, Failure> | undefined;
	let reading: Fiber.Fiber<readonly (typeof Message.Type)[], Failure> | undefined;
	const sent = Effect.suspend(() => (pending === undefined ? Effect.die("Start a message first") : Fiber.join(pending)));
	const held = Effect.suspend(() => (silence.hold === undefined ? Effect.die("Silence Discord first") : silence.hold.waiting));
	const requests = Effect.sync(() =>
		engine.server.requests.map(({ method, path, body, headers, status }) => ({
			authorization: headers.authorization,
			body: body.toString(),
			method,
			path,
			status,
		})),
	);
	return {
		answerInteraction: (content: string) =>
			Effect.gen(function* () {
				tell("a member invokes one of the bot's commands and the bot answers");
				const { id, token } = yield* engine.interact({ channel: "111", user: engine.bot.id });
				yield* call("POST", `/interactions/${id}/${token}/callback`, { data: { content }, type: 4 });
			}),
		backoffPasses: () => {
			tell("the bot's backoff passes");
			return backoffStarts.pipe(Effect.andThen(TestClock.adjust("2 seconds")));
		},
		cancelMessage: () => {
			tell("the bot gives up on the message");
			return pending === undefined ? Effect.die("Start a message first") : Fiber.interrupt(pending);
		},
		createMessage: send,
		createMessageWithTokenFrom: (variables: Record<string, string>, variable?: string) =>
			engine.restFromEnvironment(variables, variable === undefined ? undefined : Config.Redacted(variable)).pipe(
				Effect.flatMap((configured) => configured.request("POST", "/channels/111/messages", { content: "from the environment" })),
				Effect.as("sent"),
				Effect.catchTag("ConfigError", (error) => Effect.succeed(`not configured: ${error.message}`)),
				Effect.scoped,
			),
		discordHoldsMessage: () => held,
		editFails: (content: string) => {
			tell("the bot edits a message");
			return fails("PATCH", "/channels/111/messages/999", { content });
		},
		editMessage: (id: string, content: string) => call("PATCH", `/channels/111/messages/${id}`, { content }).pipe(Effect.flatMap(decodeMessage)),
		finalRetryIntervalPasses: () => passes("2 seconds", sent.pipe(Effect.flip, Effect.map(failureSeen))),
		history,
		historyArrives: () => (reading === undefined ? Effect.die("Start reading history first") : Fiber.join(reading)),
		interactionAnswerFails: (token: string) => {
			tell("the bot answers an interaction");
			return fails("POST", `/interactions/5/${token}/callback`, { type: 4 });
		},
		messageFails: (content: string) => {
			tell("the bot sends a message");
			return fails("POST", "/channels/111/messages", { content });
		},
		rateLimitIntervalPasses: () => {
			tell("two seconds pass before Discord accepts the next request");
			return passes("2 seconds", sent);
		},
		removeMessage: (id: string) => call("DELETE", `/channels/111/messages/${id}`),
		requests: () => requests,
		requestTimeoutPasses: () => {
			tell("ten seconds pass without an answer from Discord");
			return held.pipe(Effect.andThen(passes("10 seconds", sent.pipe(Effect.flip, Effect.map(failureSeen)))));
		},
		retryIntervalPasses: () => passes("2 seconds", untilTimer("2 seconds")),
		startMessage: (content: string, channel?: string) =>
			Effect.gen(function* () {
				tell("the bot starts sending a message");
				pending = yield* send(content, channel).pipe(Effect.forkScoped);
			}),
		startReadingHistory: () =>
			Effect.gen(function* () {
				tell("the bot starts reading the channel's history");
				reading = yield* history().pipe(Effect.forkScoped);
			}),
		statuses: () => Effect.map(requests, (all) => all.map(({ status }) => status)),
		waitForRateLimit: () => untilTimer("2 seconds"),
		webhookFails: (token: string) => {
			tell("the bot executes a webhook");
			return fails("POST", `/webhooks/42/${token}?wait=true`, { content: "hello" });
		},
	};
}
