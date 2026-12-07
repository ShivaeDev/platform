import { Effect, Layer, Logger, Queue } from "effect";
import { OtlpExporter } from "effect/observability";
import { TestClock } from "effect/testing";
import { BROWSER_TRACES_PATH } from "@shivaedev/contract/browserTraces.ts";
import { fakeHttpService } from "@shivaedev/test-story/server/fakeHttpService.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { browserTracing } from "#client/adapters/browserTracing.ts";

interface ExportedSpans {
	readonly resourceSpans: readonly {
		readonly resource: { readonly attributes: readonly { readonly key: string; readonly value: { readonly stringValue?: string } }[] };
		readonly scopeSpans: readonly { readonly spans: readonly { readonly name: string }[] }[];
	}[];
}

function exportedWords(body: Buffer) {
	const exported: ExportedSpans = JSON.parse(body.toString());
	return exported.resourceSpans.flatMap(({ resource, scopeSpans }) => {
		const service = resource.attributes.find(({ key }) => key === "service.name")?.value.stringValue ?? "no service";
		return scopeSpans.flatMap(({ spans }) => spans.map(({ name }) => `${service}: ${name}`));
	});
}

export const browserTracesStory = storyKit({
	clock: "test",
	*create() {
		const received = yield* Queue.unbounded<void>();
		const route = { status: 204 };
		const warnings: unknown[] = [];
		const server = yield* fakeHttpService({
			routes: {
				traces: {
					method: "POST",
					path: BROWSER_TRACES_PATH,
					reply: () => {
						Queue.offerUnsafe(received, undefined);
						return { status: route.status };
					},
				},
			},
		});
		const previousUrl = window.location.href;
		window.location.href = `${server.url}/notes`;
		const keepalive: boolean[] = [];
		const routed: typeof globalThis.fetch = (input, init) => {
			keepalive.push(init?.keepalive === true);
			return globalThis.fetch(input, init);
		};
		yield* Effect.addFinalizer(() =>
			Effect.sync(() => {
				Object.defineProperty(document, "visibilityState", { configurable: true, value: "visible" });
				window.location.href = previousUrl;
			}),
		);
		// The export interval never elapses under the test clock, so an export can only come from a flush.
		const logger = Logger.layer([
			Logger.make(({ logLevel, message }) => {
				if (logLevel === "Warn") {
					warnings.push(...(Array.isArray(message) ? message : [message]));
				}
			}),
		]);
		const context = yield* Layer.build(
			browserTracing({ exportInterval: "1 hour", fetch: routed, serviceName: "notes-web" }).pipe(Layer.provide(logger)),
		);
		return { context, keepalive, received, route, server, warnings };
	},
	inspect: ({ keepalive, server }) => ({ keepalive, requests: server.requests.map(({ path, status }) => ({ path, status })) }),
	name: "browser tracing",
	stages: ["built"],
	verbs: ({ context, keepalive, received, server, warnings }, story) => ({
		endSpan: (name: string) => {
			story.tell(`the page ends a ${name} span`);
			return Effect.provide(Effect.void.pipe(Effect.withSpan(name)), context);
		},
		exported: () =>
			Effect.gen(function* () {
				yield* Queue.take(received);
				return { keepalive: [...keepalive], spans: server.requests.flatMap(({ body }) => exportedWords(body)) };
			}),
		exports: () => Effect.sync(() => server.requests.length),
		flushes: () => {
			story.tell("the tracer exports the spans it holds");
			return Effect.provide(
				Effect.gen(function* () {
					yield* (yield* OtlpExporter.Flusher).flush;
				}),
				context,
			);
		},
		hide: (event: "pagehide" | "visibilitychange") =>
			Effect.sync(() => {
				story.tell(event === "pagehide" ? "the page is hidden as the tab closes" : "the page becomes hidden");
				if (event === "pagehide") {
					window.dispatchEvent(new Event("pagehide"));
					return;
				}
				Object.defineProperty(document, "visibilityState", { configurable: true, value: "hidden" });
				document.dispatchEvent(new Event("visibilitychange"));
			}),
		minutesPass: (minutes: number) => {
			story.tell(`${minutes} minutes pass`);
			return TestClock.adjust(`${minutes} minutes`);
		},
		warnings: () => Effect.sync(() => [...warnings]),
	}),
});

export const refusingTraceRoute = browserTracesStory.trait(
	"built",
	"the host's browser trace route refuses the page's exports with 403",
	({ route }) => {
		route.status = 403;
	},
);

export const withoutTraceRoute = browserTracesStory.trait("built", "the host serves no browser trace route", ({ route }) => {
	route.status = 404;
});
