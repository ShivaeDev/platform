import { createServer } from "node:http";
import { NodeHttpServer } from "@effect/platform-node";
import { ByteSize, Effect, Layer } from "effect";
import { HttpIncomingMessage, HttpRouter, HttpServer, HttpServerResponse } from "effect/http";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { readBoundedBody } from "#server/boundedBody.ts";
import { posted } from "#test/request-body/transport.ts";

export const requestBody = storyKit({
	after: {
		*route(state) {
			const { limit } = state;
			const routes = HttpRouter.add("POST", "/body", () =>
				readBoundedBody().pipe(
					Effect.map((body) => HttpServerResponse.uint8Array(new Uint8Array(body))),
					limit === undefined ? (effect) => effect : Effect.provideService(HttpIncomingMessage.MaxBodySize, ByteSize.bytes(limit)),
				),
			);
			const context = yield* Layer.build(
				HttpRouter.serve(routes, { disableLogger: true }).pipe(
					Layer.provideMerge(NodeHttpServer.layer(createServer, { host: "127.0.0.1", port: 0 })),
				),
			);
			const server = yield* HttpServer.HttpServer.pipe(Effect.provide(context));
			state.url = `${HttpServer.formatAddress(server.address)}/body`;
		},
	},
	create: () => Effect.sync((): { limit: number | undefined; url: string } => ({ limit: undefined, url: "" })),
	name: "a route that reads a request body",
	stages: ["route"],
	verbs: (state, story) => ({
		announces: (bytes: number) => {
			story.tell(`a caller announces ${bytes} bytes and sends none of them`);
			return posted(state.url, { chunks: [], contentLength: bytes });
		},
		posts: (...chunks: readonly Uint8Array[]) => {
			story.tell(`a caller posts ${chunks.map(({ byteLength }) => byteLength).join(" + ")} bytes without announcing a length`);
			return posted(state.url, { chunks });
		},
	}),
});

export function echoesUpTo(bytes: number) {
	return requestBody.trait("route", `the route sends back bodies of up to ${bytes} bytes`, (state) => {
		state.limit = bytes;
	});
}
