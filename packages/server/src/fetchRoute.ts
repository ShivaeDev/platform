import { Effect } from "effect";
import { HttpServerRequest, HttpServerResponse } from "effect/http";
import { readBoundedBody } from "@shivaedev/http/server/boundedBody.ts";
import { type ClientAddress, clientAddress } from "@shivaedev/identity/server/clientAddress.ts";
import { HostClientAddress } from "@shivaedev/identity/server/HostClientAddress.ts";

const BODYLESS = new Set(["GET", "HEAD"]);

export const fetchRoute = Effect.fn("Server.fetchRoute")(function* <E, R>(
	handle: (request: Request, client: ClientAddress) => Effect.Effect<Response, E, R>,
) {
	const request = yield* HttpServerRequest.HttpServerRequest;
	const body = BODYLESS.has(request.method) ? undefined : yield* readBoundedBody();
	const controller = new AbortController();
	const native = yield* HttpServerRequest.toWeb(request, { signal: controller.signal });
	const web = body === undefined ? native : new Request(native, { body, method: request.method });
	const client = yield* clientAddress(yield* HostClientAddress)(web.headers);
	const response = yield* handle(web, client).pipe(Effect.onInterrupt(() => Effect.sync(() => controller.abort())));
	return HttpServerResponse.fromWeb(response);
});
