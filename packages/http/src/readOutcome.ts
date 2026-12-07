import { Exit, Option } from "effect";
import { CircuitBreaker } from "effect/persistence";
import type { ReadClientError } from "#readClient.ts";

// Mirrors HttpClient.circuitBreakerClassifier for a read that already ended as a ReadClientError, so a timeout of
// the whole read, including its body, counts against the source.
export function readOutcome<A>(exit: Exit.Exit<A, ReadClientError>): CircuitBreaker.Outcome {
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
