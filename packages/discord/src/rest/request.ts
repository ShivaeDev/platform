import { DateTime, Effect, RcMap, Redacted, Schema } from "effect";
import { HttpClient, HttpClientError, HttpClientRequest } from "effect/http";
import type { HttpMethod } from "effect/http/HttpMethod";
import { backoff } from "@shivaedev/errors/backoff.ts";
import { readBoundedJson } from "@shivaedev/http/body.ts";
import { checkStatus } from "@shivaedev/http/checkStatus.ts";
import { RemoteRateLimited } from "@shivaedev/http/errors.ts";
import { withinExchangeBudget } from "@shivaedev/http/withinExchangeBudget.ts";
import { DiscordConfig } from "#DiscordConfig.ts";
import { DiscordErrorBody } from "#DiscordErrorBody.ts";
import { DiscordToken } from "#DiscordToken.ts";
import { DiscordTransportError } from "#errors.ts";
import type { initialize } from "#rest/initialize.ts";
import { DiscordRestLimits } from "#rest-limits/service.ts";
import { isEmpty, isRateLimited, isServerFailure } from "#restStatus.ts";
import { routeKey } from "#routeKey.ts";
import { tokenlessPath } from "#tokenlessPath.ts";

// Discord answers in well under a second, so an exchange still open after ten has hung and must give its route's queue back.
const EXCHANGE_TIMEOUT = "10 seconds";
const NESTED_ERRORS_EXCERPT_BYTES = 16 * 1024;
const DEFAULT_MAX_BODY_BYTES = 1024 * 1024;
const SERVER_FAILURE_BACKOFF = backoff("500 millis", "2 seconds");
// Discord's PATCH sets the given fields, so repeating it is as safe as a PUT; a repeated POST could create a second message.
const REPEATABLE_METHODS = new Set<HttpMethod>(["DELETE", "GET", "HEAD", "PATCH", "PUT"]);
const Limited = Schema.Struct({ global: Schema.optional(Schema.Boolean), retryAfter: Schema.Number }).pipe(
	Schema.encodeKeys({ retryAfter: "retry_after" }),
);

export interface RequestOptions {
	readonly maxBodyBytes?: number | undefined;
}

export function request(queues: Effect.Success<typeof initialize>) {
	return Effect.fn("DiscordRest.request")(function* (method: HttpMethod, path: string, body?: unknown, options: RequestOptions = {}) {
		const client = HttpClient.withScope(yield* HttpClient.HttpClient);
		const token = yield* DiscordToken;
		const config = yield* DiscordConfig;
		const rates = yield* DiscordRestLimits;
		const { global, major, route } = routeKey(method, path);
		const label = tokenlessPath(path);
		const url = `${config.apiUrl}${label}`;
		const tokenBearing = label !== path.split("?")[0];
		const tracerDisabledWhen = yield* HttpClient.TracerDisabledWhen;
		let input = HttpClientRequest.make(method)(`${config.apiUrl}${path}`).pipe(
			HttpClientRequest.setHeader("Authorization", `Bot ${Redacted.value(token)}`),
		);
		if (body !== undefined) {
			input = yield* HttpClientRequest.bodyJson(input, body);
		}
		const exchange = Effect.gen(function* () {
			const response = yield* client
				.execute(input)
				.pipe(Effect.provideService(HttpClient.TracerDisabledWhen, (sent) => tokenBearing || tracerDisabledWhen(sent)));
			yield* rates.observe(route, major, response.headers);
			if (isRateLimited(response.status)) {
				const limit = yield* readBoundedJson(response, 64 * 1024, Limited);
				yield* rates.refuse(route, major, limit.retryAfter, limit.global === true);
				return yield* new RemoteRateLimited({
					method,
					retryAfter: DateTime.add(yield* DateTime.now, { milliseconds: Math.round(limit.retryAfter * 1000) }),
					status: response.status,
					url,
				});
			}
			yield* checkStatus(response, { errorSchema: DiscordErrorBody, excerptBytes: NESTED_ERRORS_EXCERPT_BYTES, url });
			return isEmpty(response.status) ? undefined : yield* readBoundedJson(response, options.maxBodyBytes ?? DEFAULT_MAX_BODY_BYTES, Schema.Unknown);
		}).pipe(
			Effect.catchTag("HttpClientError", ({ reason }) =>
				Effect.fail(
					new DiscordTransportError({
						cause: new HttpClientError.HttpClientErrorSchema({ _tag: "HttpError", cause: reason.cause, kind: reason._tag }),
						method,
						url,
					}),
				),
			),
			withinExchangeBudget(EXCHANGE_TIMEOUT, () => new DiscordTransportError({ method, url })),
			Effect.scoped,
		);
		const queue = yield* RcMap.get(queues, `${route}:${major}`);
		return yield* rates.wait(route, major, global).pipe(
			Effect.andThen(exchange),
			Effect.retry({ times: 3, while: (error) => error._tag === "RemoteRateLimited" }),
			Effect.retry({
				schedule: SERVER_FAILURE_BACKOFF,
				times: 3,
				while: (error) =>
					REPEATABLE_METHODS.has(method)
					&& (error._tag === "DiscordTransportError" || (error._tag === "RemoteHttpError" && isServerFailure(error.status))),
			}),
			queue.withPermit,
		);
	}, Effect.scoped);
}
