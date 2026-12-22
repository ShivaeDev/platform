import { Effect, Option, Stream } from "effect";
import { FetchHttpClient, Headers, HttpClientRequest } from "effect/http";
import type { ServiceUnavailable } from "@shivaedev/errors/taxonomy.ts";
import type { CachedResponse } from "#cache.ts";
import { PaginationLinkError } from "#errors.ts";
import type { GitHubPage } from "#GitHubPage.ts";
import { jsonResponse } from "#json.ts";
import { representationRequest } from "#representationRequest.ts";
import type { requests } from "#requests.ts";

interface PaginationState {
	readonly apiUrl: string;
	readonly request: ReturnType<typeof requests>;
	readonly resource: (path: string) => string;
	readonly responseByteLimit: number;
}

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

export function pagination({ apiUrl, request, resource, responseByteLimit }: PaginationState) {
	return function listRepresentations<E = ServiceUnavailable>(
		path: string,
		beforeRequest?: (resource: string) => Effect.Effect<void, E>,
		byteLimit = responseByteLimit,
	) {
		// A redirect is refused, because fetch would carry the custom headers of the request to its destination.
		const fetchPage = Effect.fnUntraced(function* (input: HttpClientRequest.HttpClientRequest) {
			yield* beforeRequest?.(resource(new URL(input.url).pathname)) ?? Effect.void;
			const init = Option.getOrUndefined(yield* Effect.serviceOption(FetchHttpClient.RequestInit));
			return yield* Effect.provideService(request(input, byteLimit), FetchHttpClient.RequestInit, { ...init, redirect: "error" });
		});
		const first: ReturnType<typeof nextRequest> = Effect.succeed(representationRequest(apiUrl, path));
		const pages = Stream.unfold(
			first,
			Effect.fnUntraced(function* (following) {
				const input = yield* following;
				if (input === undefined) {
					return undefined;
				}
				const entry = yield* fetchPage(input);
				const page: GitHubPage = { ...jsonResponse(entry), hasNext: nextLink(entry) !== undefined };
				return [page, nextRequest(input, entry)] as const;
			}),
		);
		return Effect.map(Effect.context<Effect.Services<ReturnType<ReturnType<typeof requests>>>>(), (context) => Stream.provideContext(pages, context));
	};
}
