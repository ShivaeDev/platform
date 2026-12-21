import { NodeHttpClient } from "@effect/platform-node";
import { Effect, Schema } from "effect";
import { FetchHttpClient, HttpClientRequest } from "effect/http";
import { type FakeHttpReply, fakeHttpService } from "@shivaedev/test-story/server/fakeHttpService.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { makeApiClient } from "#apiClient.ts";

// Each transport keeps its own defaults here, redirects included, because an application's client does too.
export function transportPromotions(transport: "fetch" | "node") {
	return storyKit({
		*create() {
			const replies: { promotion: FakeHttpReply } = { promotion: { status: 202 } };
			const remote = yield* fakeHttpService({
				routes: {
					login: { path: "/login", reply: () => ({ chunks: ["Sign in"], headers: { "content-type": "text/html" } }) },
					promotion: { method: "POST", path: "/promotions", reply: () => replies.promotion },
				},
			});
			const client = yield* makeApiClient({ bodyLimit: 64, schema: Schema.Unknown, source: "releases" }).pipe(
				Effect.provide(transport === "fetch" ? FetchHttpClient.layer : NodeHttpClient.layerNodeHttp),
			);
			return { client, remote, replies };
		},
		inspect: ({ remote }) => ({ requests: remote.requests.map(({ method, path, status }) => ({ method, path, status })) }),
		name: `promotions over ${transport}`,
		stages: ["routes"],
		verbs: ({ client, remote }, story) => ({
			abandonedPromotion: () =>
				remote
					.untilAbandoned(({ path }) => path === "/promotions", { name: "abandoned promotion answer" })
					.pipe(Effect.map(({ method, path }) => `${method} ${path}`)),
			promotes: () => {
				story.tell("the client promotes a release");
				return client.send(HttpClientRequest.post(`${remote.url}/promotions`)).pipe(
					Effect.as("sent"),
					Effect.catchTag("ApiClientError", ({ reason, status }) => Effect.succeed(status === undefined ? reason : `${reason} ${status}`)),
				);
			},
			requests: () => Effect.sync(() => remote.requests.map(({ method, path }) => `${method} ${path}`)),
		}),
	});
}

type TransportPromotions = ReturnType<typeof transportPromotions>;

export function bodyWithheld(promotions: TransportPromotions) {
	return promotions.trait("routes", "the outside API withholds the body of its answer", ({ remote }) => remote.stall("promotion"));
}

export function redirectedToLogin(promotions: TransportPromotions) {
	return promotions.trait("routes", "the outside API redirects a promotion to its login page", ({ remote, replies }) => {
		replies.promotion = { headers: { location: `${remote.url}/login` }, status: 302 };
	});
}
