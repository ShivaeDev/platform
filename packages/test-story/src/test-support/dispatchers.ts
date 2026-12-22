import { Effect } from "effect";
import { fakeHttpService } from "#server/fakeHttpService.ts";
import { routeOutbound } from "#server/routeOutbound.ts";
import { storyKit } from "#server/storyKit.ts";

const SLOTS = { "fetch of an older Undici": "undici.globalDispatcher.1", "fetch of this Node version": "undici.globalDispatcher.2" };

function ignore() {
	return true;
}

function answerThrough(slot: string, url: URL) {
	return Effect.callback<string, unknown>((resume) => {
		const current: unknown = Reflect.get(globalThis, Symbol.for(slot));
		if (typeof current !== "object" || current === null || !("dispatch" in current) || typeof current.dispatch !== "function") {
			throw new Error(`Node keeps no dispatcher in ${slot}.`);
		}
		let body = "";
		function ends() {
			resume(Effect.succeed(body));
		}
		current.dispatch(
			{ method: "GET", origin: url.origin, path: url.pathname },
			{
				onComplete: ends,
				onConnect: ignore,
				onData: (chunk: Buffer) => {
					body += chunk.toString();
					return true;
				},
				onError: (error: unknown) => resume(Effect.fail(error)),
				onHeaders: ignore,
				onRequestStart: ignore,
				onResponseData: (_controller: unknown, chunk: Buffer) => {
					body += chunk.toString();
				},
				onResponseEnd: ends,
				onResponseError: (_controller: unknown, error: unknown) => resume(Effect.fail(error)),
				onResponseStart: ignore,
			},
		);
	});
}

export const dispatchers = storyKit({
	*create() {
		const github = yield* fakeHttpService({ routes: { user: { path: "/user", reply: () => ({ body: "ada" }) } } });
		yield* routeOutbound({ "github.com": github.url });
		return { github };
	},
	inspect: ({ github }) => github.requests.map(({ path }) => path),
	name: "dispatchers",
	stages: [],
	verbs: (_engine, story) => ({
		answerTo: (client: keyof typeof SLOTS, url: string) => {
			story.tell(`the ${client} requests ${url}`);
			return answerThrough(SLOTS[client], new URL(url));
		},
	}),
});
