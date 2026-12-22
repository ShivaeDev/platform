import { Effect, Layer, References } from "effect";
import { FetchHttpClient, HttpClient, HttpClientRequest, HttpRouter } from "effect/http";
import { type Rpc, RpcClient, type RpcGroup, RpcSerialization, RpcServer } from "effect/rpc";
import { logRecorder, type RecordedLog } from "@shivaedev/test-story/server/logRecorder.ts";
import { spanRecorder } from "@shivaedev/test-story/server/spanRecorder.ts";

export const ORIGIN = "http://localhost:3000";

export const recorder = Effect.gen(function* () {
	const logging = yield* logRecorder;
	const tracing = yield* spanRecorder;
	const layer = Layer.mergeAll(logging.layer, tracing.layer, Layer.succeed(References.MinimumLogLevel, "All"));
	return { layer, logs: logging.logs, spans: tracing.spans };
});

export type Recorder = Effect.Success<typeof recorder>;

export function rpcHttp<TRpcs extends Rpc.Any>(group: RpcGroup.RpcGroup<TRpcs>) {
	return RpcServer.layerHttp({ group, path: "/rpc", protocol: "http" });
}

export function serve(layer: Layer.Layer<never, never, HttpRouter.HttpRouter | RpcSerialization.RpcSerialization>) {
	return HttpRouter.toWebHandler(layer.pipe(Layer.provide(RpcSerialization.layerJson)), { disableLogger: true });
}

export function httpClient(app: { readonly handler: (request: Request) => Promise<Response> }, headers: Readonly<Record<string, string>>) {
	return RpcClient.layerProtocolHttp({
		transformClient: (client) => HttpClient.mapRequest(client, HttpClientRequest.setHeaders(headers)),
		url: `${ORIGIN}/rpc`,
	}).pipe(
		Layer.provide([FetchHttpClient.layer, RpcSerialization.layerJson]),
		Layer.provide(Layer.succeed(FetchHttpClient.Fetch, (input, init) => app.handler(new Request(input, init)))),
	);
}

export function mentions(log: RecordedLog, message: string) {
	return Array.isArray(log.message) ? log.message.includes(message) : log.message === message;
}

export function annotationsOf(logs: readonly RecordedLog[], message: string) {
	return logs.filter((log) => mentions(log, message)).map((log) => log.annotations);
}
