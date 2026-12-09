import { Effect } from "effect";
import { FetchHttpClient, HttpClient, HttpRouter, HttpServerRequest, HttpServerResponse } from "effect/http";
import { fakeHttpService } from "@shivaedev/test-story/server/fakeHttpService.ts";
import { host } from "#test/app-host/story.ts";

export const callbackDiagnostics = host.trait("configured", "a callback traces client URLs and quoted Referer headers", function* (state) {
	const blob = yield* fakeHttpService({ routes: { blob: { path: "/x", reply: () => ({ body: "blob" }) } } });
	state.blobStorageUrl = blob.url;
	state.routes = HttpRouter.add(
		"GET",
		"/api/auth/callback/github",
		Effect.gen(function* () {
			const request = yield* HttpServerRequest.HttpServerRequest;
			yield* Effect.annotateCurrentSpan({ "http.request.header.referer": request.headers.referer });
			const client = yield* HttpClient.HttpClient;
			yield* client.get(`${blob.url}/x?sv=1&sig=hidden-blob-signature&se=3`).pipe(Effect.orDie);
			return HttpServerResponse.text("ok");
		}).pipe(Effect.provide(FetchHttpClient.layer)),
	);
});
export const nestedUrlDiagnostics = host.trait("configured", "a failed route traces nested URLs in spans, events, links and resources", (state) => {
	const url = "https://hidden-user:hidden-password@example.test/path?unknown=hidden-query&unknown=hidden-repeat#hidden-fragment";
	const attributes = {
		custom: [url, { "url.query": "custom=hidden-nested-query" }],
		detail: `request failed at ${url}`,
		"http.request.header.origin": '//hidden-origin-user:hidden-origin-password@example.test/path?q="hidden-origin-query"',
		"http.request.header.referer":
			'https://example.test/path?q="hidden-header-query with spaces"&next=hidden-header-next#"hidden-header-fragment with spaces"',
		"http.response.header.location": '/path?q="hidden-location-query"#"hidden-location-fragment"',
		"http.target": "/path?arbitrary=hidden-target#hidden-target-fragment",
		"http.url": url,
		"request.query": ["array=hidden-array-query", ["nested=hidden-deep-query"]],
		"url.fragment": "hidden-standalone-fragment",
		"url.original": url,
		"url.query": "bare&empty=&encoded%20name=hidden-encoded&next=hidden-equals=tail",
	};
	state.routes = HttpRouter.add(
		"GET",
		"/urls",
		Effect.gen(function* () {
			yield* Effect.annotateCurrentSpan(attributes);
			const span = yield* Effect.currentSpan.pipe(Effect.orDie);
			span.event(`event ${url}`, 0n, attributes);
			span.addLinks([{ attributes, span }]);
			return yield* Effect.die(new Error(`failure ${url}`));
		}).pipe(Effect.withSpan(`span ${url}`)),
	);
	state.env.OTEL_RESOURCE_ATTRIBUTES = `deployment.url=${encodeURIComponent(url)}`;
});
