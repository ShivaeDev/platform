import { Effect } from "effect";
import { domFetch } from "@shivaedev/test-story/server/domFetch.ts";
import type { httpVisitor } from "@shivaedev/test-story/server/httpVisitor.ts";

async function withBodyForNode(init: RequestInit = {}) {
	return init.body instanceof Blob ? { ...init, body: await init.body.arrayBuffer() } : init;
}

// The page of the story sends its requests as this visitor's browser.
export const visitorFetch = Effect.fnUntraced(function* (
	origin: string,
	{ request }: Pick<Effect.Success<ReturnType<typeof httpVisitor>>, "request">,
) {
	const send = Effect.runPromiseWith(yield* Effect.context());
	return yield* domFetch(origin, {
		fetch: async (input, init) => send(request(input.toString(), await withBodyForNode(init))),
		location: window.location,
	});
});
