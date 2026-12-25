import { Effect } from "effect";
import { HttpClientRequest } from "effect/http";
import { readBoundedBody } from "@shivaedev/http/body.ts";
import { DEFAULT_EXCHANGE_BUDGET } from "@shivaedev/http/defaults.ts";
import { ResponseBodyTooLarge } from "@shivaedev/http/errors.ts";
import { authenticatedRequest } from "#authenticatedRequest.ts";
import { type CachedResponse, revalidatedResponse } from "#cache.ts";
import { GitHubTransportError } from "#errors.ts";
import type { GitHubState } from "#initializeGitHub.ts";
import { isUnchanged } from "#status.ts";
import { transportFailure, unanswered } from "#transportFailure.ts";

// Far above what GitHub sends: a page of a hundred long issues, a wide comparison and the tree of a large repository all fit.
const ANSWER_LIMIT = 32 * 1024 * 1024;

export function requests({ cache, rates }: GitHubState) {
	return Effect.fn("GitHub.request")(function* (input: HttpClientRequest.HttpClientRequest, limit = ANSWER_LIMIT) {
		const key = JSON.stringify([input.url, input.urlParams, input.headers.accept]);
		const cached = input.method === "GET" ? cache.get(key) : undefined;
		const request = cached?.etag === undefined ? input : HttpClientRequest.setHeader(input, "If-None-Match", cached.etag);
		const response = yield* authenticatedRequest(rates)(request, cached === undefined ? undefined : "revalidate");
		if (isUnchanged(response) && cached !== undefined) {
			if (cached.bytes.byteLength > limit) {
				return yield* new ResponseBodyTooLarge({ limit });
			}
			const entry = revalidatedResponse(cached, response);
			cache.set(key, entry);
			return entry;
		}
		const path = new URL(input.url).pathname;
		const bytes = yield* readBoundedBody(response, limit).pipe(
			Effect.catchTag("HttpClientError", (error) => Effect.fail(transportFailure(path, error))),
			Effect.timeoutOrElse({
				duration: DEFAULT_EXCHANGE_BUDGET,
				orElse: () => Effect.fail(new GitHubTransportError({ path }, { cause: unanswered() })),
			}),
		);
		const entry: CachedResponse = {
			bytes: new Uint8Array(bytes).buffer,
			etag: response.headers.etag,
			headers: response.headers,
			status: response.status,
		};
		if (input.method === "GET" && response.headers.etag !== undefined) {
			cache.set(key, entry);
		}
		return entry;
	}, Effect.scoped);
}
