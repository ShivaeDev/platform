import { Cause, Option } from "effect";
import { failureKind } from "@shivaedev/contract/failureKind.ts";
import { wordsOf } from "@shivaedev/kit/pressing/wordsOf.ts";
import { commandFailure } from "#unexpectedFailure.ts";

// What a person reads about a command that failed: the server's own words where it refused what they asked, and otherwise what platform says of it.
export function failureWords(cause: Cause.Cause<unknown>): string {
	const error = Option.getOrUndefined(Cause.findErrorOption(cause));
	const refused = failureKind(error) === "framework" ? "" : wordsOf(error);
	return refused || commandFailure(cause).message;
}
