import { type Duration, Effect, Layer } from "effect";
import { FetchHttpClient, HttpClient, HttpClientResponse } from "effect/http";
import { OtlpExporter, OtlpSerialization, OtlpTracer } from "effect/observability";
import { BROWSER_TRACES_PATH } from "@shivaedev/contract/browserTraces.ts";

export interface BrowserTracingOptions {
	readonly exportInterval?: Duration.Input;
	readonly fetch?: typeof globalThis.fetch;
	readonly serviceName?: string;
	readonly serviceVersion?: string;
}

const MAX_BATCH_SIZE = 32;

const NO_TRACE_ROUTE = "the host serves no browser trace route (enable browserTraces on the host); browser tracing is off for this page";

const offWithoutTraceRoute = Layer.effect(
	HttpClient.HttpClient,
	Effect.gen(function* () {
		const client = yield* HttpClient.HttpClient;
		let off = false;
		return HttpClient.transform(client, (response, request) => {
			const dropped = Effect.sync(() => HttpClientResponse.fromWeb(request, new Response(null, { status: 204 })));
			if (off) {
				return dropped;
			}
			return Effect.flatMap(response, (answer) => {
				if (answer.status !== 404) {
					return Effect.succeed(answer);
				}
				off = true;
				return Effect.logWarning(NO_TRACE_ROUTE).pipe(Effect.andThen(dropped));
			});
		});
	}),
);

// The page's atom registry is never disposed, so spans that end shortly before a tab closes reach the host only through a flush when the page is hidden.
const flushWhenHidden = Layer.effectDiscard(
	Effect.gen(function* () {
		const flusher = yield* OtlpExporter.Flusher;
		const context = yield* Effect.context();
		function flush() {
			Effect.runForkWith(context)(flusher.flush);
		}
		function hidden() {
			if (document.visibilityState === "hidden") {
				flush();
			}
		}
		yield* Effect.acquireRelease(
			Effect.sync(() => {
				window.addEventListener("pagehide", flush);
				document.addEventListener("visibilitychange", hidden);
			}),
			() =>
				Effect.sync(() => {
					window.removeEventListener("pagehide", flush);
					document.removeEventListener("visibilitychange", hidden);
				}),
		);
	}),
);

export function browserTracing(options: BrowserTracingOptions = {}) {
	const tracer = OtlpTracer.layer({
		...(options.exportInterval === undefined ? {} : { exportInterval: options.exportInterval }),
		maxBatchSize: MAX_BATCH_SIZE,
		resource: { serviceName: options.serviceName ?? "browser", serviceVersion: options.serviceVersion },
		url: new URL(BROWSER_TRACES_PATH, window.location.href).href,
	});
	return flushWhenHidden.pipe(
		Layer.provideMerge(tracer),
		Layer.provide(OtlpSerialization.layerJson),
		Layer.provide(offWithoutTraceRoute),
		Layer.provide(FetchHttpClient.layer),
		// keepalive lets the export sent while the page hides finish after it unloads; browsers cap keepalive bodies at 64 KiB, hence the small batches.
		Layer.provide(Layer.succeed(FetchHttpClient.RequestInit, { keepalive: true })),
		Layer.provide(options.fetch === undefined ? Layer.empty : Layer.succeed(FetchHttpClient.Fetch, options.fetch)),
	);
}
