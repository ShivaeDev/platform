import { Effect } from "effect";
import type { FakeHttpHold, FakeHttpRequestRecord, fakeHttpService } from "@shivaedev/test-story/server/fakeHttpService.ts";
import { type HostState, io } from "#test/app-host/state.ts";

export interface Upstream {
	readonly hold: FakeHttpHold;
	readonly server: Effect.Success<ReturnType<typeof fakeHttpService>>;
}

export function fetchRouteVerbs(state: HostState, tell: (line: string) => void) {
	return {
		abortWhileUpstreamWaits: () =>
			Effect.gen(function* () {
				if (state.upstream === undefined) {
					return yield* Effect.die("Serve the Fetch API routes first");
				}
				const { hold, server } = state.upstream;
				const controller = new AbortController();
				tell("a client posts to the relay route, which waits on its upstream");
				const response = fetch(`${state.url}/fetch/upstream`, { body: "relay", method: "POST", signal: controller.signal });
				response.catch(() => undefined);
				yield* hold.waiting;
				tell("the client disconnects while the upstream is still answering");
				controller.abort();
				yield* server.untilAbandoned((request: FakeHttpRequestRecord) => request.path === "/answer", { name: "upstream request abandoned" });
				return "upstream request aborted";
			}),
		postToFetchRoute: (body: string, headers: Readonly<Record<string, string>> = {}) => {
			tell(`a client posts ${JSON.stringify(body)} to a Fetch API route`);
			return io(async () => {
				const response = await fetch(`${state.url}/fetch/echo`, { body, headers, method: "POST" });
				const answer: unknown = response.ok ? await response.json() : `status ${response.status}`;
				return answer;
			});
		},
	};
}
