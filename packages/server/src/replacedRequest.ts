import { Effect } from "effect";
import { HttpServerRequest } from "effect/http";

type Parts = Partial<Pick<HttpServerRequest.HttpServerRequest, "arrayBuffer" | "text" | "upgrade">>;

// Effect's own `modify` changes only the address and the headers, and a copy of a request would lose what its class keeps for itself.
export function replacedRequest(parts: Parts) {
	return Effect.map(
		HttpServerRequest.HttpServerRequest,
		(request): HttpServerRequest.HttpServerRequest =>
			new Proxy(request, { get: (target, key, receiver) => (key in parts ? Reflect.get(parts, key) : Reflect.get(target, key, receiver)) }),
	);
}
