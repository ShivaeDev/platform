import { Exit, Option } from "effect";
import { CircuitBreaker } from "effect/persistence";
import type { ApiClientError } from "#apiClient.ts";

// Mirrors HttpClient.circuitBreakerClassifier for an exchange that already ended as an ApiClientError, so a timeout of
// the whole exchange, including its body, counts against the source.
export function exchangeOutcome<A>(exit: Exit.Exit<A, ApiClientError>): CircuitBreaker.Outcome {
	if (Exit.isSuccess(exit)) {
		return CircuitBreaker.success;
	}
	const error = Exit.findErrorOption(exit);
	if (Option.isNone(error)) {
		return CircuitBreaker.ignored;
	}
	const { reason, status } = error.value;
	if (reason === "timeout" || reason === "transport" || [408, 500, 502, 503, 504].includes(status ?? 0)) {
		return CircuitBreaker.failure();
	}
	return reason === "status" && status !== 429 ? CircuitBreaker.success : CircuitBreaker.ignored;
}
