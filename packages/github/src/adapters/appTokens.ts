import { Cache, Clock, Context, Effect, Exit, Layer, Option, type Redacted, Schema } from "effect";
import { Signature } from "effect/crypto";
import { type HttpClient, HttpClientRequest } from "effect/http";
import { readBoundedJson } from "@shivaedev/http/body.ts";
import { DEFAULT_EXCHANGE_BUDGET, withinExchangeBudget } from "@shivaedev/http/withinExchangeBudget.ts";
import { type AppSigner, appJwt } from "#appJwt.ts";
import { authenticatedRequest } from "#authenticatedRequest.ts";
import { GitHubAppError } from "#errors.ts";
import { GitHubConfig } from "#GitHubConfig.ts";
import { GitHubToken } from "#GitHubToken.ts";
import type { AppInstallation } from "#githubApp.ts";
import { rateLimits } from "#rateLimits.ts";
import { repository } from "#repositoryPaths.ts";
import { resolveApiUrl } from "#resolveApiUrl.ts";
import { githubMessage } from "#status.ts";
import { TokenRefresh } from "#TokenRefresh.ts";

const Installation = Schema.Struct({ id: Schema.Number });
const AccessToken = Schema.Struct({ expiresAt: Schema.DateFromString, token: Schema.RedactedFromValue(Schema.String) }).pipe(
	Schema.encodeKeys({ expiresAt: "expires_at" }),
);

export function appTokens(signer: AppSigner, options: AppInstallation) {
	return Layer.effectContext(
		Effect.gen(function* () {
			const signed = appJwt(signer).pipe(Effect.provideService(Signature.Signature, yield* Signature.Signature));
			if (!("installationId" in options || "owner" in options)) {
				return Context.make(GitHubToken, Effect.map(signed, Option.some)).pipe(Context.add(TokenRefresh, undefined));
			}
			const context = yield* Effect.context<HttpClient.HttpClient>();
			const { apiUrl } = yield* GitHubConfig;
			let installationId = "installationId" in options ? options.installationId : undefined;
			const request = appRequests(apiUrl);
			const installationToken = Effect.fn("GitHub.installationToken")(function* () {
				const jwt = yield* signed;
				if (installationId === undefined && "owner" in options && options.owner !== undefined) {
					const path = `${repository(options.owner, options.repository)}/installation`;
					installationId = (yield* request("GET", path, jwt, Installation)).id;
				}
				const access = yield* request("POST", `/app/installations/${installationId}/access_tokens`, jwt, AccessToken, {
					permissions: options.scope?.permissions,
					repositories: options.scope?.repositories,
					"repository_ids": options.scope?.repositoryIds,
				});
				const now = yield* Clock.currentTimeMillis;
				return { ...access, timeToLive: Math.max(0, access.expiresAt.getTime() - now - 300_000) };
			});
			const cache = yield* Cache.makeWith((_: undefined) => Effect.provide(installationToken(), context), {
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
		method: "GET" | "POST",
		path: string,
		jwt: Redacted.Redacted<string>,
		schema: TSchema,
		body?: unknown,
	) {
		let input = HttpClientRequest.make(method)(resolveApiUrl(apiUrl, path), {
			headers: { Accept: "application/vnd.github+json" },
		});
		if (body !== undefined) {
			input = yield* HttpClientRequest.bodyJson(input, body).pipe(Effect.mapError((cause) => new GitHubAppError({ reason: "encode" }, { cause })));
		}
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
			Effect.mapError((cause) => new GitHubAppError({ reason: cause._tag === "HttpClientError" ? "transport" : "response" }, { cause })),
			withinExchangeBudget(DEFAULT_EXCHANGE_BUDGET, () => new GitHubAppError({ reason: "transport" })),
		);
	}, Effect.scoped);
}
