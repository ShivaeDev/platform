import { Effect } from "effect";
import { errorWords } from "@shivaedev/test-story/server/answers.ts";

const REFUSALS = new Map([
	["forbidden", "permission denied"],
	["unauthorized", "sign in required"],
]);

function refusalWords(error: unknown) {
	const words = errorWords(error);
	return REFUSALS.get(words) ?? words;
}

export function answer<A, E, R>(request: Effect.Effect<A, E, R>) {
	return Effect.match(request, { onFailure: refusalWords, onSuccess: (value): A | string => value });
}
