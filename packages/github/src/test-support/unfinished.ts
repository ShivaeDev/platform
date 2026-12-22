import type { FakeHttpReply } from "@shivaedev/test-story/server/fakeHttpService.ts";

// The answer starts and never ends, so a call that finishes has let go of it.
export function unfinished(reply: FakeHttpReply = {}, start: string | Uint8Array = ""): FakeHttpReply {
	return {
		...reply,
		chunks: (async function* () {
			yield start;
			await Promise.withResolvers<void>().promise;
		})(),
	};
}
