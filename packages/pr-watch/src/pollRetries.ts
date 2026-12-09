import { Clock, Duration, Effect, Pull, Schedule } from "effect";
import { backoff } from "@shivaedev/errors/backoff.ts";
import { WatchError } from "#model.ts";
import { requestFailure } from "#requestFailure.ts";

const outageLimit = 60 * 60_000;

export function pollRetries(interval: number) {
	const stepping = Schedule.toStep(backoff(interval, "5 minutes"));
	let step: Effect.Success<typeof stepping> | undefined;
	let outage: { since: number; error: unknown } | undefined;
	return {
		check: Effect.gen(function* () {
			if (outage !== undefined && (yield* Clock.currentTimeMillis) - outage.since >= outageLimit) {
				return yield* new WatchError(
					{ message: `GitHub outage exceeded 1 hour: ${requestFailure(outage.error).message}`, reason: "outage" },
					{ cause: outage.error },
				);
			}
		}),
		delay: (error: unknown, pacing: number) =>
			Effect.gen(function* () {
				const now = yield* Clock.currentTimeMillis;
				outage = { error, since: outage?.since ?? now };
				step ??= yield* stepping;
				// The backoff never ends, so its step never reports done; the zero wait only answers the type.
				const [, wait] = yield* step(now, error).pipe(Pull.catchDone(() => Effect.succeed([undefined, Duration.zero] as const)));
				const delay = Math.max(pacing, Duration.toMillis(wait), (requestFailure(error).retryAt ?? now) - now);
				return Math.min(delay, outage.since + outageLimit - now);
			}),
		reset: () => {
			step = undefined;
			outage = undefined;
		},
	};
}
