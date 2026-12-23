import { Cause, Effect, Exit, Option, Predicate, Queue, Schedule } from "effect";
import { backoff } from "@shivaedev/errors/backoff.ts";
import { isTransientFailure } from "@shivaedev/errors/taxonomy.ts";

export function retriesLive<E>(failure: Cause.Cause<E>): boolean {
	const error = Cause.findErrorOption(failure);
	return Option.isNone(error) || Predicate.isTagged(error.value, "RpcClientError") || isTransientFailure(error.value);
}

// A declared failure is the server's answer, so the query shows it even while a transient one is asked again.
export function shownAsFailed<E>(failure: Option.Option<Cause.Cause<E>>, retry: boolean): boolean {
	const error = Option.flatMap(failure, Cause.findErrorOption);
	return !retry || Option.exists(error, (value) => !Predicate.isTagged(value, "RpcClientError"));
}

interface LiveRetryOptions<E, R> {
	readonly attempt: Effect.Effect<void, E, R>;
	readonly ended: (failure: Option.Option<Cause.Cause<E>>, retry: boolean) => void;
	readonly reopened: Effect.Effect<void, E, R>;
	readonly resume: Queue.Queue<void>;
	readonly wasLive: () => boolean;
}

export function liveRetry<E, R>({ attempt, ended, reopened, resume, wasLive }: LiveRetryOptions<E, R>) {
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
			if (!retry) {
				return;
			}
			yield* Effect.raceFirst(wait(undefined), reopened);
		}
	});
	return Effect.raceFirst(Effect.as(run, false), Effect.as(Queue.take(resume), true)).pipe(
		Effect.repeat({ while: (restarted) => restarted }),
		Effect.asVoid,
	);
}
