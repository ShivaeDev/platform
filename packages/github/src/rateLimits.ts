import { Clock, DateTime, Effect } from "effect";
import type { Headers } from "effect/http";
import type { GitHubRateLimited } from "#errors.ts";

export function rateLimits() {
	return { blocked: new Map<string, GitHubRateLimited>(), failures: new Map<string, number>() };
}

export function resourceOf(path: string, headers?: Headers.Headers) {
	const named = headers?.["x-ratelimit-resource"];
	if (named !== undefined) {
		return named;
	}
	if (path === "/graphql") {
		return "graphql";
	}
	return path.startsWith("/search/") ? "search" : "core";
}

export type RateLimits = ReturnType<typeof rateLimits>;

export const failRateLimited = Effect.fnUntraced(function* (path: string, error: GitHubRateLimited) {
	const fields = { path, resource: error.resource, retryAt: DateTime.formatIso(error.retryAt) };
	yield* Effect.logWarning("GitHub rate limited", fields);
	const span = yield* Effect.currentSpan.pipe(Effect.option);
	if (span._tag === "Some") {
		span.value.event("GitHub.rateLimited", yield* Clock.currentTimeNanos, fields);
	}
	return yield* error;
});
