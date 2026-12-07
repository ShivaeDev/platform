import { Cause, type Duration, Effect, Option, Predicate, Queue, Schedule } from "effect";
import { readsAgain } from "#transientRejections.ts";

export function retriesLive<E>(failure: Cause.Cause<E>, transient: readonly string[] = []): boolean {
	const error = Cause.findErrorOption(failure);
	return Option.isNone(error) || Predicate.isTagged(error.value, "RpcClientError") || readsAgain(error.value, transient);
}

// A declared failure is the server's answer, so the query shows it even while a transient one is asked again.
export function shownAsFailed<E>(failure: Option.Option<Cause.Cause<E>>, retry: boolean): boolean {
	const error = Option.flatMap(failure, Cause.findErrorOption);
	return !retry || Option.exists(error, (value) => !Predicate.isTagged(value, "RpcClientError"));
}

export function liveRetry<E, R>(
	attempt: Effect.Effect<void, E, R>,
	ended: (failure: Option.Option<Cause.Cause<E>>, retry: boolean) => void,
	{
		delay = "1 second",
		resume,
		transient = [],
	}: { readonly delay?: Duration.Input | undefined; readonly resume?: Queue.Queue<void>; readonly transient?: readonly string[] | undefined } = {},
) {
	const next = Effect.matchCause(attempt, {
		onFailure: (failure) => {
			const retry = retriesLive(failure, transient);
			ended(Option.some(failure), retry);
			return retry;
		},
		onSuccess: () => {
			ended(Option.none(), true);
			return true;
		},
	});
	const run = Effect.repeat(next, {
		schedule: Schedule.jittered(Schedule.min([Schedule.exponential(delay, 2), Schedule.spaced("30 seconds")])),
		while: (retry) => retry,
	}).pipe(Effect.asVoid);
	return resume === undefined
		? run
		: Effect.suspend(() => Effect.raceFirst(Effect.as(run, false), Effect.as(Queue.take(resume), true))).pipe(
				Effect.repeat({ while: (restarted) => restarted }),
				Effect.asVoid,
			);
}
