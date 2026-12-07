import * as ProblemDetails from "effect/http/ProblemDetails";
import { problemDetails } from "@shivaedev/errors/problemDetails.ts";
import { Forbidden } from "@shivaedev/errors/taxonomy.ts";

// identity lists exact origins; a literal wildcard or pattern in that list never grants a credentialed origin.
export function trustedOrigin(origin: string, trusted: readonly string[]): boolean {
	return !origin.includes("*") && trusted.includes(origin);
}

export function refusedOrigin() {
	return ProblemDetails.toResponse(problemDetails(new Forbidden({ message: "Local same-origin requests only" })));
}
