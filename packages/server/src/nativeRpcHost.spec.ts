import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { nativeHost } from "#test/nativeHost.ts";

// These calls pass none of the host's middleware, so only the boundary around the handlers keeps the error from the client.
nativeHost.it(
	"without the host's middleware, a handler that throws tells the reader the app's words and not the error, for a value, a stream and a stream already running",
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
