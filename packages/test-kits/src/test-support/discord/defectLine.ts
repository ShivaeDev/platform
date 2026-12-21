import { Effect } from "effect";

// A misuse of the fake ends the story with a defect; this answers the first line of its message.
export function defectLine<A, R>(misuse: Effect.Effect<A, never, R>) {
	return misuse.pipe(
		Effect.as("accepted"),
		Effect.catchDefect((defect) => Effect.succeed(defect instanceof Error ? defect.message.split("\n")[0] : defect)),
	);
}
