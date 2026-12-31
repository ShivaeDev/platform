import { HttpClientRequest } from "effect/http";

export function asRequest(request: HttpClientRequest.HttpClientRequest | string) {
	return typeof request === "string" ? HttpClientRequest.get(request) : request;
}
