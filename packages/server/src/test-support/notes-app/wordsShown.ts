import { Predicate } from "effect";
import { errorWords } from "@shivaedev/test-story/server/answers.ts";

export const APP_WORDS = {
	message: "Your notes are safe. Please try that again.",
	unavailable: "Your notes are out of reach. Try again in a minute.",
};

const own: ReadonlySet<unknown> = new Set(Object.values(APP_WORDS));

// A failure in the app's own words is told in full; any other by the name of its class.
export function wordsShown(error: unknown) {
	return Predicate.hasProperty(error, "message") && own.has(error.message) ? `${errorWords(error)}: ${String(error.message)}` : errorWords(error);
}
