import { Effect } from "effect";
import { type FakeHttpRequestRecord, fakeHttpService } from "@shivaedev/test-story/server/fakeHttpService.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { echoServer, type FetchRouteState } from "#test/fetch-route/echoServer.ts";

function answer(response: Promise<Response>) {
	return Effect.promise(async () => {
		const reply = await response;
		const body: unknown = reply.ok ? await reply.json() : `status ${reply.status}`;
		return body;
	});
}

export const fetchRoutes = storyKit({
	after: { route: (state) => echoServer(state.routes) },
	*create() {
		const upstream = yield* fakeHttpService({ routes: { answer: { path: "/answer", reply: () => ({ body: "upstream answer" }) } } });
		const routes: FetchRouteState = { calls: [], limit: undefined, trustedProxy: undefined, upstreamUrl: upstream.url, url: "" };
		return { hold: yield* upstream.hold("answer"), routes, upstream };
	},
	inspect: ({ routes }) => routes,
	name: "Fetch API routes outside an application host",
	stages: ["route"],
	verbs: ({ hold, routes, upstream }, story) => ({
		abortWhileUpstreamWaits: () =>
			Effect.gen(function* () {
				const controller = new AbortController();
				story.tell("a client calls the relay route, which waits on its upstream");
				fetch(`${routes.url}/relay`, { signal: controller.signal }).catch(() => undefined);
				yield* hold.waiting;
				story.tell("the client disconnects while the upstream is still answering");
				controller.abort();
				yield* upstream.untilAbandoned((request: FakeHttpRequestRecord) => request.path === "/answer", { name: "upstream request abandoned" });
				return "upstream request aborted";
			}),
		get: () => {
			story.tell("a client GETs the echo route");
			return answer(fetch(`${routes.url}/echo`));
		},
		handledCalls: () => Effect.sync(() => [...routes.calls]),
		post: (body: string, headers: Readonly<Record<string, string>> = {}) => {
			story.tell(
				`a client POSTs ${JSON.stringify(body)} to the echo route${Object.keys(headers).length === 0 ? "" : ` with ${JSON.stringify(headers)}`}`,
			);
			return answer(fetch(`${routes.url}/echo`, { body, headers, method: "POST" }));
		},
	}),
});

export function bodyLimit(bytes: number) {
	return fetchRoutes.trait("route", `the server limits request bodies to ${bytes} bytes`, ({ routes }) => {
		routes.limit = bytes;
	});
}

export function hostTrusts(trustedProxy: string) {
	return fetchRoutes.trait("route", `the server provides HostClientAddress trusting ${trustedProxy} as a proxy`, ({ routes }) => {
		routes.trustedProxy = trustedProxy;
	});
}
