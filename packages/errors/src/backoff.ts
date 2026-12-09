import { type Duration, Schedule } from "effect";

// The cap comes before the jitter: capped first, the clients that failed together keep drawing different waits at the cap instead of
// all waiting exactly the maximum.
export function backoff(first: Duration.Input, maximum: Duration.Input) {
	return Schedule.jittered(Schedule.min([Schedule.exponential(first), Schedule.spaced(maximum)]));
}
