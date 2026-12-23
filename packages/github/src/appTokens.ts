import { Cache, Clock, Context, Effect, Exit, Layer, Option, type Redacted, Schema } from "effect";
import { Signature } from "effect/crypto";
import { HttpClientRequest } from "effect/http";
import { readBoundedJson } from "@shivaedev/http/body.ts";
import { DEFAULT_EXCHANGE_BUDGET } from "@shivaedev/http/defaults.ts";
import { type AppSigner, appJwt } from "#appJwt.ts";
import { authenticatedRequest } from "#authenticatedRequest.ts";
import { GitHubAppError } from "#errors.ts";
import { GitHubConfig } from "#GitHubConfig.ts";
import { GitHubToken } from "#GitHubToken.ts";
import type { AppInstallation } from "#githubApp.ts";
import { rateLimits } from "#rateLimits.ts";
import { resolveApiUrl } from "#resolveApiUrl.ts";
import { githubMessage } from "#status.ts";
import { TokenRefresh } from "#TokenRefresh.ts";
import { transportReason, unanswered } from "#transportFailure.ts";

const AccessToken = Schema.Struct({ expiresAt: Schema.DateFromString, token: Schema.RedactedFromValue(Schema.String) }).pipe(
	Schema.encodeKeys({ expiresAt: "expires_at" }),
);

export function appTokens(signer: AppSigner, options: AppInstallation) {
	return Layer.effectContext(
		Effect.gen(function* () {
			const signed = appJwt(signer).pipe(Effect.provideService(Signature.Signature, yield* Signature.Signature));
			const { installationId, scope } = options;
			if (installationId === undefined) {
				return Context.make(GitHubToken, Effect.map(signed, Option.some)).pipe(Context.add(TokenRefresh, undefined));
			}
			const { apiUrl } = yield* GitHubConfig;
			const request = appRequests(apiUrl);
			const installationToken = Effect.fn("GitHub.installationToken")(function* () {
				const jwt = yield* signed;
				const access = yield* request(`/app/installations/${installationId}/access_tokens`, jwt, AccessToken, {
					permissions: scope?.permissions,
					repositories: scope?.repositories,
				});
				const now = yield* Clock.currentTimeMillis;
				return { ...access, timeToLive: Math.max(0, access.expiresAt.getTime() - now - 300_000) };
			});
			const cache = yield* Cache.makeWith((_: undefined) => installationToken(), {
				capacity: 1,
				timeToLive: (exit) => (Exit.isSuccess(exit) ? exit.value.timeToLive : 0),
			});
			return Context.make(
				GitHubToken,
				Effect.map(Cache.get(cache, undefined), ({ token }) => Option.some(token)),
			).pipe(
				Context.add(TokenRefresh, (rejected) =>
					Cache.invalidateWhen(cache, undefined, ({ token }) => Option.isSome(rejected) && token === rejected.value),
				),
			);
		}),
	);
}

function refusal(cause: object) {
	return new GitHubAppError({
		detail: "bodyExcerpt" in cause && typeof cause.bodyExcerpt === "string" ? githubMessage(cause.bodyExcerpt) : undefined,
		reason: "status",
		status: "status" in cause && typeof cause.status === "number" ? cause.status : 403,
	});
}

function appRequests(apiUrl: string) {
	const rates = rateLimits();
	return Effect.fnUntraced(function* <TSchema extends Schema.Constraint>(
		path: string,
		jwt: Redacted.Redacted<string>,
		schema: TSchema,
		body: unknown,
	) {
		const input = yield* HttpClientRequest.post(resolveApiUrl(apiUrl, path), { headers: { Accept: "application/vnd.github+json" } }).pipe(
			HttpClientRequest.bodyJson(body),
			Effect.mapError((cause) => new GitHubAppError({ reason: "encode" }, { cause })),
		);
		const response = yield* authenticatedRequest(rates)(input)
			.pipe(Effect.provideService(GitHubToken, Option.some(jwt)), Effect.provideService(TokenRefresh, undefined))
			.pipe(
				Effect.mapError((cause) => {
					if (cause._tag === "GitHubRateLimited") {
						return cause;
					}
					return cause._tag === "GitHubTransportError" ? new GitHubAppError({ reason: "transport" }, { cause: cause.cause }) : refusal(cause);
				}),
			);
		return yield* readBoundedJson(response, 64 * 1024, schema).pipe(
			Effect.mapError((cause) =>
				cause._tag === "HttpClientError"
					? new GitHubAppError({ reason: "transport" }, { cause: transportReason(cause) })
					: new GitHubAppError({ reason: "response" }, { cause }),
			),
			Effect.timeoutOrElse({
				duration: DEFAULT_EXCHANGE_BUDGET,
				orElse: () => Effect.fail(new GitHubAppError({ reason: "transport" }, { cause: unanswered() })),
			}),
		);
	}, Effect.scoped);
}
