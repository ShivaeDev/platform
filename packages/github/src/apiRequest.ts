import { HttpClientRequest } from "effect/http";

export function apiRequest(method: "DELETE" | "GET" | "PATCH" | "POST" | "PUT", apiUrl: string, path: string) {
	return HttpClientRequest.make(method)(new URL(path, apiUrl).href, { headers: { Accept: "application/vnd.github+json" } });
}
