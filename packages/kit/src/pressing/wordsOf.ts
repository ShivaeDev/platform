import { Predicate } from "effect";

// What a failure says about itself, or nothing.
export function wordsOf(error: unknown): string {
	return Predicate.hasProperty(error, "message") && Predicate.isString(error.message) ? error.message : "";
}
