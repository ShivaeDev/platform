import { HttpClientRequest } from "effect/http";
import { resolveApiUrl } from "#resolveApiUrl.ts";

export function representationRequest(apiUrl: string, path: string) {
	return HttpClientRequest.get(resolveApiUrl(apiUrl, path), { headers: { Accept: "application/vnd.github+json" } });
}
