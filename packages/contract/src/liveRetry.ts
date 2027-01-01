import { Cause, Effect, Exit, Option, Predicate, Queue, Schedule } from "effect";
import { backoff } from "@shivaedev/errors/backoff.ts";
import { isTransientFailure, isUnauthorized } from "@shivaedev/errors/taxonomy.ts";

export function retriesLive<E>(failure: Cause.Cause<E>): boolean {
	const error = Cause.findErrorOption(failure);
	return Option.isNone(error) || Predicate.isTagged(error.value, "RpcClientError") || isTransientFailure(error.value);
}

// A failure that says no more than that the connection ended is no answer. Any other one is, such as an answer that a page from before a deployment
// cannot read, so the query shows it even while it is asked again.
export function shownAsFailed<E>(failure: Option.Option<Cause.Cause<E>>, retry: boolean): boolean {
	return (
		!retry
		|| Option.exists(
			failure,
			(cause) => Cause.hasDies(cause) || Option.exists(Cause.findErrorOption(cause), (error) => !Predicate.isTagged(error, "RpcClientError")),
		)
	);
}

interface LiveRetryOptions<E, R> {
	readonly attempt: Effect.Effect<void, E, R>;
	readonly ended: (failure: Option.Option<Cause.Cause<E>>, retry: boolean) => void;
	readonly renewed: Effect.Effect<void, E, R>;
	readonly reopened: Effect.Effect<void, E, R>;
	readonly resume: Queue.Queue<void>;
	readonly wasLive: () => boolean;
}

export function liveRetry<E, R>({ attempt, ended, renewed, reopened, resume, wasLive }: LiveRetryOptions<E, R>) {
	const start = Schedule.toStepWithSleep(backoff("1 second", "30 seconds"));
	const run = Effect.gen(function* () {
		let wait = yield* start;
		while (true) {
			const failure = Exit.getCause(yield* Effect.exit(attempt));
			const retry = Option.isNone(failure) || retriesLive(failure.value);
			if (wasLive()) {
				wait = yield* start;
			}
			ended(failure, retry);
			if (retry) {
				yield* Effect.raceFirst(wait(undefined), reopened);
			} else if (Option.exists(Option.flatMap(failure, Cause.findErrorOption), isUnauthorized)) {
				// The wait keeps a server that refuses every connection from being asked without a pause.
				yield* Effect.all([renewed, wait(undefined)], { concurrency: "unbounded", discard: true });
			} else {
				return;
			}
		}
	});
	return Effect.raceFirst(Effect.as(run, false), Effect.as(Queue.take(resume), true)).pipe(
		Effect.repeat({ while: (restarted) => restarted }),
		Effect.asVoid,
	);
}
