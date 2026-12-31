import { Clock, Context, DateTime, Deferred, type Duration, Effect, type Exit } from "effect";
import type { JobRegistration } from "#server/definition.ts";
import { RetryAt } from "#server/definition.ts";

export interface Attempt {
	readonly deadline: number;
	ended: { readonly at: number; readonly exit: Exit.Exit<unknown, unknown> } | undefined;
	readonly id: string;
	readonly overlaps: boolean;
	readonly queue: string;
	readonly retryCount: number;
}

interface Gate {
	readonly opened: Deferred.Deferred<void>;
	readonly reached: Deferred.Deferred<void>;
}

export function gateKeeper() {
	const gates = new Map<string, Gate>();
	function gate(name: string): Gate {
		const found = gates.get(name) ?? { opened: Deferred.makeUnsafe<void>(), reached: Deferred.makeUnsafe<void>() };
		gates.set(name, found);
		return found;
	}
	function open(name: string) {
		return Effect.asVoid(Deferred.succeed(gate(name).opened, undefined));
	}
	return {
		open,
		openAll: Effect.suspend(() => Effect.forEach(gates.keys(), open, { discard: true })),
		reached: (name: string) => Deferred.await(gate(name).reached),
		waitAt: (name: string) => Effect.andThen(Deferred.succeed(gate(name).reached, undefined), Deferred.await(gate(name).opened)),
	};
}

type GateKeeper = ReturnType<typeof gateKeeper>;

export class CurrentAttempt extends Context.Service<CurrentAttempt, { readonly turn: number; readonly waitAt: GateKeeper["waitAt"] }>()(
	"@shivaedev/jobs/test/CurrentAttempt",
) {}

// A handler that waits until its story opens the gate.
export function waitsAt(gate: string) {
	return CurrentAttempt.use(({ waitAt }) => waitAt(gate));
}

// The first effect on a job's first attempt, the second on its second, and the last one from then on.
export function inTurn<R>(...turns: readonly Effect.Effect<unknown, unknown, R>[]) {
	return CurrentAttempt.use(({ turn }): Effect.Effect<unknown, unknown, R> => turns[Math.min(turn, turns.length) - 1] ?? Effect.void);
}

export function retryIn(wait: Duration.Input, reason: string) {
	return Effect.flatMap(DateTime.now, (now) => new RetryAt({ at: DateTime.addDuration(now, wait), reason }));
}

export function recorded(
	attempts: Attempt[],
	{ waitAt }: GateKeeper,
	{ queue, run }: JobRegistration<string | CurrentAttempt>,
): JobRegistration<string> {
	return {
		queue,
		run: Effect.fnUntraced(function* (job) {
			const earlier = attempts.filter(({ id }) => id === job.id);
			const attempt: Attempt = {
				deadline: (yield* Clock.currentTimeMillis) + job.expireInSeconds * 1000,
				ended: undefined,
				id: job.id,
				overlaps: earlier.some(({ ended }) => ended === undefined),
				queue: queue.name,
				retryCount: job.retryCount,
			};
			attempts.push(attempt);
			return yield* run(job).pipe(
				Effect.provideService(CurrentAttempt, { turn: earlier.length + 1, waitAt }),
				Effect.onExit((exit) =>
					Effect.map(Clock.currentTimeMillis, (at) => {
						attempt.ended = { at, exit };
					}),
				),
			);
		}),
	};
}
