import { Effect, Layer, Queue } from "effect";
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
		const server = yield* fakeHttpService({
			routes: {
				traces: {
					method: "POST",
					path: BROWSER_TRACES_PATH,
					reply: () => {
						Queue.offerUnsafe(received, undefined);
						return { status: 204 };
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
		const context = yield* Layer.build(browserTracing({ exportInterval: "1 hour", fetch: routed, serviceName: "notes-web" }));
		return { context, keepalive, received, server };
	},
	inspect: ({ keepalive, server }) => ({ keepalive, requests: server.requests.map(({ path, status }) => ({ path, status })) }),
	name: "browser tracing",
	stages: ["built"],
	verbs: ({ context, keepalive, received, server }, story) => ({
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
	}),
});
