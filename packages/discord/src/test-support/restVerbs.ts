import type { Context } from "effect";
import { Cause, Clock, Config, DateTime, Duration, Effect, Fiber, type Redacted, Schema, type Scope } from "effect";
import type { HttpMethod } from "effect/http/HttpMethod";
import * as TestClock from "effect/testing/TestClock";
import type { RemoteNotFound, RemoteRateLimited } from "@shivaedev/http/errors.ts";
import type { fakeDiscord } from "@shivaedev/test-kits/discord/fake.ts";
import type { FakeHttpHold } from "@shivaedev/test-story/server/fakeHttpService.ts";
import { until } from "@shivaedev/test-story/server/until.ts";
import { passes, untilTimer, type WatchedClock } from "@shivaedev/test-story/server/watchedClock.ts";
import { DiscordErrorBody } from "#DiscordErrorBody.ts";
import type { DiscordTransportError } from "#errors.ts";
import type { DiscordGateway } from "#gateway/service.ts";
import type { RequestOptions } from "#rest/request.ts";
import { DiscordRest } from "#rest/service.ts";

const Message = Schema.Struct({ channelId: Schema.String, content: Schema.String, id: Schema.String }).pipe(
	Schema.encodeKeys({ channelId: "channel_id" }),
);

type Engine = Effect.Success<ReturnType<typeof fakeDiscord>> & {
	context: Context.Context<Context.Service.Identifier<typeof DiscordRest> | Context.Service.Identifier<typeof DiscordGateway>>;
	independentRest: Effect.Effect<typeof DiscordRest.Service, Config.ConfigError, Scope.Scope>;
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

function rateLimitSeen({ method, retryAfter, status, url }: RemoteRateLimited) {
	return {
		method,
		path: new URL(url).pathname,
		retryAfter: retryAfter === undefined ? undefined : DateTime.formatIso(retryAfter),
		status,
	};
}

const Invocation = Schema.Struct({ id: Schema.String, token: Schema.String });

function transportSeen(error: DiscordTransportError) {
	return { cause: error.cause?.kind, rendered: [error.message, JSON.stringify(error), Cause.pretty(Cause.fail(error))].join("\n") };
}

function failureSeen({ bodyExcerpt, message, url }: RemoteNotFound) {
	return { bodyExcerpt, message, path: new URL(url).pathname };
}

function request<TSchema extends Schema.ConstraintDecoder<unknown>>(
	method: HttpMethod,
	path: string,
	schema: TSchema,
	body?: unknown,
	options?: RequestOptions,
) {
	return DiscordRest.use((rest) => rest.request(method, path, body, options)).pipe(Effect.flatMap(Schema.decodeUnknownEffect(schema)));
}

type Interaction = Effect.Success<ReturnType<Engine["interact"]>>;

export function restVerbs(engine: Engine, tell: (line: string) => void) {
	function history() {
		return request("GET", "/channels/111/messages", Schema.Array(Message)).pipe(Effect.provide(engine.context));
	}
	function send(content: string, channel = "111") {
		return request("POST", `/channels/${channel}/messages`, Message, { content }).pipe(Effect.provide(engine.context));
	}
	function answer(interaction: Interaction, content: string) {
		return request("POST", `/interactions/${interaction.id}/${interaction.token}/callback`, Schema.Unknown, { data: { content }, type: 4 }).pipe(
			Effect.provide(engine.context),
		);
	}
	let pending: Fiber.Fiber<Effect.Success<ReturnType<typeof send>>, Effect.Error<ReturnType<typeof send>>> | undefined;
	let queued: typeof pending;
	let reading: Fiber.Fiber<Effect.Success<ReturnType<typeof history>>, Effect.Error<ReturnType<typeof history>>> | undefined;
	return {
		answerInteraction: (interaction: Interaction, content: string) => {
			tell("the bot answers an interaction");
			return answer(interaction, content);
		},
		answerLostInteraction: (token: string) => {
			tell("the bot answers an interaction");
			return request("POST", `/interactions/5/${token}/callback`, Schema.Unknown, { type: 4 }).pipe(
				Effect.provide(engine.context),
				Effect.andThen(Effect.die("Discord answered a call the story expected it to drop")),
				Effect.catchTag("DiscordTransportError", (error) => Effect.succeed(transportSeen(error))),
			);
		},
		answerThenLoseFollowUp: () =>
			Effect.gen(function* () {
				tell("a user invokes the bot's command and the bot defers its answer");
				const { id, token } = Schema.decodeUnknownSync(Invocation)(yield* engine.interact({ channel: "111", user: "100" }));
				yield* request("POST", `/interactions/${id}/${token}/callback`, Schema.Unknown, { type: 5 }).pipe(Effect.provide(engine.context));
				tell("the bot posts its follow-up through the interaction's webhook");
				return yield* request("POST", `/webhooks/100/${token}?wait=true`, Schema.Unknown, { content: "done" }).pipe(
					Effect.provide(engine.context),
					Effect.andThen(Effect.die("Discord delivered a follow-up the story expected it to cut off")),
					Effect.catchTag("DiscordTransportError", (error) => Effect.succeed({ token, ...transportSeen(error) })),
				);
			}),
		answerUnknownInteraction: (token: string) => {
			tell("the bot answers an interaction Discord does not know");
			return request("POST", `/interactions/5/${token}/callback`, Schema.Unknown, { type: 4 }).pipe(
				Effect.provide(engine.context),
				Effect.andThen(Effect.die("Discord accepted a call the story expected it to refuse")),
				Effect.catchTag("RemoteNotFound", (error) => Effect.succeed(failureSeen(error))),
			);
		},
		backoffsPass: () =>
			Effect.gen(function* () {
				if (reading === undefined) {
					return yield* Effect.die("Start reading history first");
				}
				for (const retry of ["first", "second"]) {
					yield* backoffStarts;
					tell(`the bot's ${retry} backoff passes`);
					yield* TestClock.adjust("2 seconds");
				}
				return yield* Fiber.join(reading);
			}),
		cancelMessage: () => (pending === undefined ? Effect.die("Start a message first") : Fiber.interrupt(pending)),
		cancelQueuedMessage: () => {
			tell("the bot gives up on the waiting message");
			return queued === undefined ? Effect.die("Queue a message first") : Fiber.interrupt(queued);
		},
		createMessage: (content: string, channel?: string) => send(content, channel),
		createMessageWithIndependentClient: (content: string) =>
			Effect.scoped(
				Effect.gen(function* () {
					const rest = yield* engine.independentRest;
					return yield* request("POST", "/channels/111/messages", Message, { content }).pipe(Effect.provideService(DiscordRest, rest));
				}),
			),
		createMessageWithTokenFrom: (variables: Record<string, string>, variable?: string) =>
			Effect.scoped(
				Effect.gen(function* () {
					const rest = yield* engine.restFromEnvironment(variables, variable === undefined ? undefined : Config.Redacted(variable));
					const created = yield* request("POST", "/channels/111/messages", Message, { content: "from the environment" }).pipe(
						Effect.provideService(DiscordRest, rest),
					);
					return created.content;
				}),
			).pipe(Effect.catchTag("ConfigError", (error) => Effect.succeed(`not configured: ${error.message}`))),
		createRejectedMessage: (content: string) =>
			send(content).pipe(
				Effect.andThen(Effect.die("Discord accepted a message the story expected it to reject")),
				Effect.catchTag("RemoteHttpError", ({ errorBody, status }) =>
					Schema.is(DiscordErrorBody)(errorBody)
						? Effect.succeed({ code: errorBody.code, fields: Object.keys(errorBody.errors ?? {}), message: errorBody.message, status })
						: Effect.die(`Discord's rejection did not decode as DiscordErrorBody: ${String(errorBody)}`),
				),
			),
		createUndeliveredMessage: (content: string) =>
			send(content).pipe(Effect.catchTag("DiscordTransportError", ({ cause }) => Effect.succeed({ cause: cause?.kind }))),
		credentialsSent: () => Effect.sync(() => engine.server.requests.map(({ headers }) => headers.authorization)),
		discordHoldsInteractionAnswer: () =>
			engine.silence.hold === undefined ? Effect.die("Silence Discord's interaction callbacks first") : engine.silence.hold.waiting,
		discordHoldsMessage: () => (engine.silence.hold === undefined ? Effect.die("Silence Discord first") : engine.silence.hold.waiting),
		editMessage: (id: string, content: string) =>
			request("PATCH", `/channels/111/messages/${id}`, Message, { content }).pipe(Effect.provide(engine.context)),
		editMissingMessage: () =>
			request("PATCH", "/channels/111/messages/999", Message, { content: "absent" }).pipe(
				Effect.provide(engine.context),
				Effect.catchTag("RemoteNotFound", () => Effect.succeed("message not found")),
			),
		executeLostWebhook: (token: string) => {
			tell("the bot executes a webhook");
			return request("POST", `/webhooks/42/${token}?wait=true`, Schema.Unknown, { content: "hello" }).pipe(
				Effect.provide(engine.context),
				Effect.andThen(Effect.die("Discord answered a call the story expected it to drop")),
				Effect.catchTag("DiscordTransportError", (error) => Effect.succeed(transportSeen(error))),
			);
		},
		executeUnknownWebhook: (token: string) => {
			tell("the bot executes a webhook Discord does not know");
			return request("POST", `/webhooks/42/${token}?wait=true`, Schema.Unknown, { content: "hello" }).pipe(
				Effect.provide(engine.context),
				Effect.andThen(Effect.die("Discord accepted a call the story expected it to refuse")),
				Effect.catchTag("RemoteNotFound", (error) => Effect.succeed(failureSeen(error))),
			);
		},
		finalRetryIntervalPasses: () =>
			pending === undefined
				? Effect.die("Start a message first")
				: passes("2 seconds", Fiber.join(pending).pipe(Effect.catchTag("RemoteRateLimited", (limited) => Effect.succeed(rateLimitSeen(limited))))),
		history,
		historyWithin: (maxBodyBytes: number) =>
			request("GET", "/channels/111/messages", Schema.Array(Message), undefined, { maxBodyBytes }).pipe(
				Effect.provide(engine.context),
				Effect.catchTag("ResponseBodyTooLarge", ({ limit }) => Effect.succeed({ tooLarge: limit })),
			),
		interactionArrives: () => {
			tell("a member invokes one of the bot's commands");
			return engine.interact({ channel: "111", user: engine.bot.id });
		},
		rateLimitIntervalPasses: () => {
			tell("two seconds pass before Discord accepts the next request");
			return pending === undefined ? Effect.die("Start a message before advancing its retry clock") : passes("2 seconds", Fiber.join(pending));
		},
		releaseDiscord: () => (engine.silence.hold === undefined ? Effect.die("Silence Discord first") : engine.silence.hold.release),
		removeMessage: (id: string) => request("DELETE", `/channels/111/messages/${id}`, Schema.Void).pipe(Effect.provide(engine.context)),
		requests: () =>
			Effect.sync(() =>
				engine.server.requests.map(({ method, path, body, headers, status }) => ({
					authorization: headers.authorization,
					body: body.toString(),
					method,
					path,
					status,
				})),
			),
		requestTimeoutPasses: () =>
			Effect.gen(function* () {
				if (pending === undefined || engine.silence.hold === undefined) {
					return yield* Effect.die("Silence Discord and start a message first");
				}
				yield* engine.silence.hold.waiting;
				tell("ten seconds pass without an answer from Discord");
				return yield* passes("10 seconds", Fiber.join(pending).pipe(Effect.catchTag("DiscordTransportError", (error) => Effect.succeed(error._tag))));
			}),
		retryIntervalPasses: () => passes("2 seconds", untilTimer("2 seconds")),
		startInteractionAnswer: (interaction: Interaction, content: string) =>
			Effect.gen(function* () {
				tell("the bot starts answering an interaction");
				yield* answer(interaction, content).pipe(Effect.forkScoped);
			}),
		startMessage: (content: string, channel?: string) =>
			Effect.gen(function* () {
				tell("the bot starts sending a message");
				pending = yield* send(content, channel).pipe(Effect.forkScoped);
			}),
		startQueuedMessage: (content: string, channel?: string) =>
			Effect.gen(function* () {
				tell("the bot starts another message that waits for the one in flight");
				queued = yield* send(content, channel).pipe(Effect.forkScoped);
				// Let the new call run until it blocks on its channel's queue.
				yield* Effect.yieldNow;
			}),
		startReadingHistory: () =>
			Effect.gen(function* () {
				tell("the bot starts reading the channel's history");
				reading = yield* history().pipe(Effect.forkScoped);
			}),
		waitForRateLimit: () => untilTimer("2 seconds"),
	};
}
