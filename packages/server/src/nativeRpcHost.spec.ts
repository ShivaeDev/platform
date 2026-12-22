import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { nativeHost } from "#test/nativeHost.ts";

// An application's own RPC server has none of appHost's middleware, so only the served handlers' boundary keeps the error from the client.
nativeHost.it(
	"on an application's own RPC server, a handler that throws tells the reader the app's words and not the error, for a value, a stream and a stream already running",
	[],
	function* ({ reads }) {
		const answer = "failed with internal server error: Your notes are safe. Please try that again.";
		yield* outcomes([
			["a note", () => reads("a note"), answer],
			["the notes", () => reads("the notes"), answer],
			["the feed", () => reads("the feed"), answer],
		]);
	},
);
