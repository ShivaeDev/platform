import { Cause, Option, Predicate } from "effect";
import { failureKind } from "@shivaedev/contract/failureKind.ts";
import { unexpectedFailure } from "#unexpectedFailure.ts";

// What a person reads about a failure: the server's own words where it refused what they asked, and otherwise what platform says of it.
export function failureWords(cause: Cause.Cause<unknown>): string {
	const error = Option.getOrUndefined(Cause.findErrorOption(cause));
	const refused = failureKind(error) !== "framework" && Predicate.hasProperty(error, "message") && Predicate.isString(error.message);
	return refused ? String(error.message) : unexpectedFailure(cause).message;
}
