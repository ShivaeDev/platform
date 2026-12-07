import { Effect, Redacted, Schema } from "effect";
import { HttpClient, HttpClientRequest } from "effect/http";
import type { HttpMethod } from "effect/http/HttpMethod";
import { readBoundedJson } from "@shivaedev/http/body.ts";
import { checkStatus } from "@shivaedev/http/checkStatus.ts";
import { DiscordConfig } from "#DiscordConfig.ts";
import { DiscordToken } from "#DiscordToken.ts";
import { DiscordRateLimited, DiscordTransportError } from "#errors.ts";
import type { initialize } from "#rest/initialize.ts";
import { DiscordRestLimits } from "#rest-limits/service.ts";
import { isEmpty, isRateLimited } from "#restStatus.ts";
import { routeKey } from "#routeKey.ts";

const Limited = Schema.Struct({ global: Schema.optional(Schema.Boolean), retryAfter: Schema.Number }).pipe(
	Schema.encodeKeys({ retryAfter: "retry_after" }),
);

export function request(lock: Effect.Success<typeof initialize>) {
	return Effect.fn("DiscordRest.request")(
		function* (method: HttpMethod, path: string, body?: unknown) {
			const client = HttpClient.withScope(yield* HttpClient.HttpClient);
			const token = yield* DiscordToken;
			const config = yield* DiscordConfig;
			const rates = yield* DiscordRestLimits;
			const { major, route } = routeKey(method, path);
			let input = HttpClientRequest.make(method)(`${config.apiUrl}${path}`).pipe(
				HttpClientRequest.setHeader("Authorization", `Bot ${Redacted.value(token)}`),
			);
			if (body !== undefined) {
				input = yield* HttpClientRequest.bodyJson(input, body);
			}
			// Each retry first waits in the limits service for the reset that the refused attempt recorded.
			return yield* Effect.gen(function* () {
				yield* rates.wait(route, major);
				const response = yield* client.execute(input);
				yield* rates.observe(route, major, response.headers);
				if (isRateLimited(response.status)) {
					const limit = yield* readBoundedJson(response, 64 * 1024, Limited);
					yield* rates.refuse(route, major, limit.retryAfter, limit.global === true);
					return yield* new DiscordRateLimited({ retryAfter: limit.retryAfter });
				}
				yield* checkStatus(response);
				return isEmpty(response.status) ? undefined : yield* readBoundedJson(response, 1024 * 1024, Schema.Unknown);
			}).pipe(Effect.scoped, Effect.retry({ times: 3, while: (error) => error._tag === "DiscordRateLimited" }));
		},
		lock.withPermit,
		Effect.catchTag("HttpClientError", () => Effect.fail(new DiscordTransportError({}))),
	);
}
