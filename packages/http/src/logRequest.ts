import { Effect } from "effect";
import type { HttpClientRequest } from "effect/http";
import { maskedPath } from "@shivaedev/errors/maskedPath.ts";
import { parsedUrl } from "#parsedUrl.ts";

function loggedUrl(url: string) {
	const parsed = parsedUrl(url);
	return parsed === undefined ? "<invalid>" : `${parsed.origin}${maskedPath(parsed.pathname)}`;
}

export function logRequest(request: HttpClientRequest.HttpClientRequest, source: string) {
	return Effect.logDebug("Outside API request").pipe(Effect.annotateLogs({ method: request.method, source, url: loggedUrl(request.url) }));
}
