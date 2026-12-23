import { Cause } from "effect";
import type { HttpClientError } from "effect/http";
import { DEFAULT_EXCHANGE_BUDGET } from "@shivaedev/http/defaults.ts";
import { GitHubTransportError } from "#errors.ts";

// Effect's error writes the whole address into its message, and a query such as `q` can name something private.
// The path says which call failed, so only the reason underneath is kept.
export function transportReason({ reason }: HttpClientError.HttpClientError) {
	return reason.cause ?? reason.description;
}

export function transportFailure(path: string, error: HttpClientError.HttpClientError) {
	return new GitHubTransportError({ path }, { cause: transportReason(error) });
}

export function unanswered() {
	return new Cause.TimeoutError(`GitHub did not finish its answer within ${DEFAULT_EXCHANGE_BUDGET}`);
}
