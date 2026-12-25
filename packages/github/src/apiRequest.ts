import { HttpClientRequest } from "effect/http";

export function apiRequest(method: "DELETE" | "GET" | "PATCH" | "POST" | "PUT", apiUrl: string, path: string) {
	return HttpClientRequest.make(method)(path, { headers: { Accept: "application/vnd.github+json" } }).pipe(HttpClientRequest.prependUrl(apiUrl));
}
