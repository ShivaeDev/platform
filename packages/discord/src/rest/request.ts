import { DateTime, Effect, Redacted, Schema } from "effect";
import { HttpClient, HttpClientError, HttpClientRequest } from "effect/http";
import type { HttpMethod } from "effect/http/HttpMethod";
import { readBoundedJson } from "@shivaedev/http/body.ts";
import { checkStatus } from "@shivaedev/http/checkStatus.ts";
import { RemoteRateLimited } from "@shivaedev/http/errors.ts";
import { DiscordConfig } from "#DiscordConfig.ts";
import { DiscordErrorBody } from "#DiscordErrorBody.ts";
import { DiscordToken } from "#DiscordToken.ts";
import { DiscordTransportError } from "#errors.ts";
import type { initialize } from "#rest/initialize.ts";
import { DiscordRestLimits } from "#rest-limits/service.ts";
import { isEmpty, isRateLimited } from "#restStatus.ts";
import { routeKey } from "#routeKey.ts";
import { tokenlessPath } from "#tokenlessPath.ts";

// Discord answers in well under a second, so an exchange still open after ten has hung and must give the REST lock back.
const EXCHANGE_TIMEOUT = "10 seconds";
const NESTED_ERRORS_EXCERPT_BYTES = 16 * 1024;
const DEFAULT_MAX_BODY_BYTES = 1024 * 1024;
const Limited = Schema.Struct({ global: Schema.optional(Schema.Boolean), retryAfter: Schema.Number }).pipe(
	Schema.encodeKeys({ retryAfter: "retry_after" }),
);

export interface RequestOptions {
	readonly maxBodyBytes?: number | undefined;
}

export function request(lock: Effect.Success<typeof initialize>) {
	return Effect.fn("DiscordRest.request")(
		function* (method: HttpMethod, path: string, body?: unknown, options: RequestOptions = {}) {
			const client = HttpClient.withScope(yield* HttpClient.HttpClient);
			const token = yield* DiscordToken;
			const config = yield* DiscordConfig;
			const rates = yield* DiscordRestLimits;
			const { major, route } = routeKey(method, path);
			const label = tokenlessPath(path);
			const url = `${config.apiUrl}${label}`;
			// Effect's client span records the full URL, and plain HttpClient has no public path redaction, so a token-bearing call is not traced.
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
				return isEmpty(response.status)
					? undefined
					: yield* readBoundedJson(response, options.maxBodyBytes ?? DEFAULT_MAX_BODY_BYTES, Schema.Unknown);
			}).pipe(Effect.timeoutOrElse({ duration: EXCHANGE_TIMEOUT, orElse: () => Effect.fail(new DiscordTransportError({})) }), Effect.scoped);
			return yield* rates
				.wait(route, major)
				.pipe(Effect.andThen(exchange), Effect.retry({ times: 3, while: (error) => error._tag === "RemoteRateLimited" }));
		},
		lock.withPermit,
		Effect.catchTag("HttpClientError", (error) =>
			Effect.fail(new DiscordTransportError({ cause: HttpClientError.HttpClientErrorSchema.fromHttpClientError(error) })),
		),
	);
}
