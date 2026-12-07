import type { Context } from "effect";
import { type Config, DateTime, Effect, Fiber, Schema, type Scope } from "effect";
import type { RemoteNotFound, RemoteRateLimited } from "@shivaedev/http/errors.ts";
import type { fakeDiscord } from "@shivaedev/test-kits/discord/fake.ts";
import type { FakeHttpHold } from "@shivaedev/test-story/server/fakeHttpService.ts";
import { passes, untilTimer } from "@shivaedev/test-story/server/watchedClock.ts";
import { DiscordErrorBody } from "#DiscordErrorBody.ts";
import type { DiscordGateway } from "#gateway/service.ts";
import { request } from "#request.ts";
import { DiscordRest } from "#rest/service.ts";

const Message = Schema.Struct({ channelId: Schema.String, content: Schema.String, id: Schema.String }).pipe(
	Schema.encodeKeys({ channelId: "channel_id" }),
);

type Engine = Effect.Success<ReturnType<typeof fakeDiscord>> & {
	context: Context.Context<Context.Service.Identifier<typeof DiscordRest> | Context.Service.Identifier<typeof DiscordGateway>>;
	independentRest: Effect.Effect<typeof DiscordRest.Service, never, Scope.Scope>;
	restFromEnvironment: (variables: Record<string, string>) => Effect.Effect<typeof DiscordRest.Service, Config.ConfigError, Scope.Scope>;
	silence: { hold?: FakeHttpHold };
};

function rateLimitSeen({ method, retryAfter, status, url }: RemoteRateLimited) {
	return {
		method,
		path: new URL(url).pathname,
		retryAfter: retryAfter === undefined ? undefined : DateTime.formatIso(retryAfter),
		status,
	};
}

function failureSeen({ bodyExcerpt, message, url }: RemoteNotFound) {
	return { bodyExcerpt, message, path: new URL(url).pathname };
}

export function restVerbs(engine: Engine, tell: (line: string) => void) {
	function send(content: string, channel = "111") {
		return request("POST", `/channels/${channel}/messages`, Message, { content }).pipe(Effect.provide(engine.context));
	}
	let pending: Fiber.Fiber<Effect.Success<ReturnType<typeof send>>, Effect.Error<ReturnType<typeof send>>> | undefined;
	let queued: typeof pending;
	return {
		answerUnknownInteraction: (token: string) => {
			tell("the bot answers an interaction Discord does not know");
			return request("POST", `/interactions/5/${token}/callback`, Schema.Unknown, { type: 4 }).pipe(
				Effect.provide(engine.context),
				Effect.andThen(Effect.die("Discord accepted a call the story expected it to refuse")),
				Effect.catchTag("RemoteNotFound", (error) => Effect.succeed(failureSeen(error))),
			);
		},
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
		createMessageWithTokenFrom: (variables: Record<string, string>) =>
			Effect.scoped(
				Effect.gen(function* () {
					const rest = yield* engine.restFromEnvironment(variables);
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
		editMessage: (id: string, content: string) =>
			request("PATCH", `/channels/111/messages/${id}`, Message, { content }).pipe(Effect.provide(engine.context)),
		editMissingMessage: () =>
			request("PATCH", "/channels/111/messages/999", Message, { content: "absent" }).pipe(
				Effect.provide(engine.context),
				Effect.catchTag("RemoteNotFound", () => Effect.succeed("message not found")),
			),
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
		history: () => request("GET", "/channels/111/messages", Schema.Array(Message)).pipe(Effect.provide(engine.context)),
		historyWithin: (maxBodyBytes: number) =>
			request("GET", "/channels/111/messages", Schema.Array(Message), undefined, { maxBodyBytes }).pipe(
				Effect.provide(engine.context),
				Effect.catchTag("ResponseBodyTooLarge", ({ limit }) => Effect.succeed({ tooLarge: limit })),
			),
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
		startMessage: (content: string, channel?: string) =>
			Effect.gen(function* () {
				tell("the bot starts sending a message");
				pending = yield* send(content, channel).pipe(Effect.forkScoped);
			}),
		startQueuedMessage: (content: string, channel?: string) =>
			Effect.gen(function* () {
				tell("the bot starts another message that waits for the one in flight");
				queued = yield* send(content, channel).pipe(Effect.forkScoped);
				// Let the new call run until it blocks on the bot's REST serialization.
				yield* Effect.yieldNow;
			}),
		waitForRateLimit: () => untilTimer("2 seconds"),
	};
}
