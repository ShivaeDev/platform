import { Effect, Layer } from "effect";
import { FetchHttpClient, HttpClient, HttpClientResponse } from "effect/http";
import { OtlpExporter, OtlpSerialization, OtlpTracer } from "effect/observability";
import { BROWSER_TRACES_PATH } from "@shivaedev/contract/browserTraces.ts";
import { namedHost } from "@shivaedev/contract/namedHost.ts";

export interface BrowserTracingOptions {
	readonly fetch?: typeof globalThis.fetch;
	readonly serviceName?: string | undefined;
}

const MAX_BATCH_SIZE = 32;

const NO_TRACE_ROUTE = "the host serves no browser trace route; browser tracing is off for this page";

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
		function flushHidden() {
			if (document.visibilityState === "hidden") {
				Effect.runForkWith(context)(flusher.flush);
			}
		}
		yield* Effect.acquireRelease(
			Effect.sync(() => document.addEventListener("visibilitychange", flushHidden)),
			() => Effect.sync(() => document.removeEventListener("visibilitychange", flushHidden)),
		);
	}),
);

function fetchOfTheMoment(...request: Parameters<typeof globalThis.fetch>) {
	return globalThis.fetch(...request);
}

export function browserTracing(options: BrowserTracingOptions = {}) {
	const tracer = Layer.suspend(() =>
		OtlpTracer.layer({
			maxBatchSize: MAX_BATCH_SIZE,
			resource: { serviceName: options.serviceName ?? "browser" },
			url: new URL(BROWSER_TRACES_PATH, namedHost()?.origin ?? window.location.href).href,
		}),
	);
	return flushWhenHidden.pipe(
		Layer.provideMerge(tracer),
		Layer.provide(OtlpSerialization.layerJson),
		Layer.provide(offWithoutTraceRoute),
		Layer.provide(FetchHttpClient.layer),
		// keepalive lets the export sent while the page hides finish after it unloads; browsers cap keepalive bodies at 64 KiB, hence the small batches.
		Layer.provide(Layer.succeed(FetchHttpClient.RequestInit, { keepalive: true })),
		Layer.provide(Layer.succeed(FetchHttpClient.Fetch, options.fetch ?? fetchOfTheMoment)),
	);
}
