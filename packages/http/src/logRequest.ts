import { Effect } from "effect";
import type { HttpClientRequest } from "effect/http";
import { loggedUrl } from "#privateExchange.ts";

export function logRequest(request: HttpClientRequest.HttpClientRequest, source: string, privatePath: boolean | undefined) {
	return Effect.logDebug("Outside API request").pipe(
		Effect.annotateLogs({ method: request.method, source, url: loggedUrl(request.url, privatePath) }),
	);
}
