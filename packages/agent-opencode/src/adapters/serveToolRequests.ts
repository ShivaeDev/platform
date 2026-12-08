import { createServer } from "node:http";
import * as NodeHttpServer from "@effect/platform-node/NodeHttpServer";
import { ByteSize, Effect, type Scope } from "effect";
import { HttpIncomingMessage, HttpServer, HttpServerRequest, HttpServerResponse } from "effect/http";
import type { BackendUnavailable } from "@shivaedev/agent/failures.ts";
import { fetchRoute } from "@shivaedev/http/server/fetchRoute.ts";
import { HostClientAddress } from "@shivaedev/http/server/HostClientAddress.ts";
import { unavailable } from "#failure.ts";

const LOOPBACK = "127.0.0.1";
// A tool call's arguments are one model turn's output, far below 1 MiB, the host's default; the MCP SDK's own 4 MiB cap applies only after its server is built.
const TOOL_REQUEST_LIMIT = ByteSize.bytes(1024 * 1024);
const onlyPosted = HttpServerResponse.empty({ headers: { allow: "POST" }, status: 405 });
export function serveToolRequests(answer: (request: Request) => Promise<Response>): Effect.Effect<string, BackendUnavailable, Scope.Scope> {
	return Effect.gen(function* () {
		const server = yield* NodeHttpServer.make(createServer, { host: LOOPBACK, port: 0 });
		const respond = Effect.gen(function* () {
			const request = yield* HttpServerRequest.HttpServerRequest;
			if (request.method !== "POST") {
				return onlyPosted;
			}
			return yield* fetchRoute((web) => Effect.promise(() => answer(web)));
		}).pipe(
			Effect.provideService(HttpIncomingMessage.MaxBodySize, TOOL_REQUEST_LIMIT),
			// The listener is loopback-only with no proxy in front, so no forwarding header is trusted.
			Effect.provideService(HostClientAddress, {}),
		);
		yield* server.serve(respond);
		return HttpServer.formatAddress(server.address);
	}).pipe(Effect.mapError(unavailable));
}
