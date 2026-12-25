import { Effect, Option, Stream } from "effect";
import { FetchHttpClient, Headers, HttpClientRequest } from "effect/http";
import { apiRequest } from "#apiRequest.ts";
import type { CachedResponse } from "#cache.ts";
import { PaginationLinkError } from "#errors.ts";
import { GitHubConfig } from "#GitHubConfig.ts";
import type { GitHubState } from "#initializeGitHub.ts";
import { jsonResponse } from "#json.ts";
import { requests } from "#requests.ts";

function nextLink(entry: CachedResponse) {
	return Headers.parseLink(entry.headers.link ?? "").find(({ rel }) => rel.includes("next"))?.target;
}

const nextRequest = Effect.fnUntraced(function* (request: HttpClientRequest.HttpClientRequest, entry: CachedResponse) {
	const link = nextLink(entry);
	if (link === undefined) {
		return undefined;
	}
	const current = new URL(request.url);
	const url = `${current.origin}${current.pathname}`;
	const next = yield* Effect.try({
		catch: () => new PaginationLinkError({ reason: "invalid", url }),
		try: () => new URL(link, current),
	});
	if (next.origin !== current.origin) {
		return yield* new PaginationLinkError({ reason: "cross-origin", url });
	}
	return HttpClientRequest.setUrl(request, next);
});

export function list(state: GitHubState) {
	const request = requests(state);
	// A redirect is refused, because fetch would carry the custom headers of the request to its destination.
	const fetchPage = Effect.fnUntraced(function* (input: HttpClientRequest.HttpClientRequest) {
		const init = Option.getOrUndefined(yield* Effect.serviceOption(FetchHttpClient.RequestInit));
		return yield* Effect.provideService(request(input), FetchHttpClient.RequestInit, { ...init, redirect: "error" });
	});
	return Effect.fn("GitHub.list")(function* (path: string) {
		const { apiUrl } = yield* GitHubConfig;
		const first: ReturnType<typeof nextRequest> = Effect.succeed(apiRequest("GET", apiUrl, path));
		const pages = Stream.unfold(
			first,
			Effect.fnUntraced(function* (following) {
				const input = yield* following;
				if (input === undefined) {
					return undefined;
				}
				const entry = yield* fetchPage(input);
				return [{ ...jsonResponse(entry), hasNext: nextLink(entry) !== undefined }, nextRequest(input, entry)] as const;
			}),
		);
		return Stream.provideContext(pages, yield* Effect.context<Effect.Services<ReturnType<typeof request>>>());
	});
}
