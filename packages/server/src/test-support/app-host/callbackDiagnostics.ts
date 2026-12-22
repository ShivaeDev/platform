import { Effect } from "effect";
import { FetchHttpClient, HttpClient, HttpRouter, HttpServerRequest, HttpServerResponse } from "effect/http";
import { fakeHttpService } from "@shivaedev/test-story/server/fakeHttpService.ts";
import { host } from "#test/app-host/story.ts";

export const callbackDiagnostics = host.trait(
	"configured",
	"a sign-in callback traces its Referer and fetches a picture through a signed URL",
	function* (state) {
		const blob = yield* fakeHttpService({ routes: { blob: { path: "/x", reply: () => ({ body: "blob" }) } } });
		state.blobStorageUrl = blob.url;
		state.routes = HttpRouter.add(
			"GET",
			"/api/auth/callback/github",
			Effect.gen(function* () {
				const request = yield* HttpServerRequest.HttpServerRequest;
				yield* Effect.annotateCurrentSpan({ "http.request.header.referer": request.headers.referer });
				const client = yield* HttpClient.HttpClient;
				yield* client.get(`${blob.url}/x?sig=hidden-blob-signature`).pipe(Effect.orDie);
				return HttpServerResponse.text("ok");
			}).pipe(Effect.provide(FetchHttpClient.layer)),
		);
	},
);
