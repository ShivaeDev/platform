import { type Cause, Clock, Context, Duration, Effect, Exit } from "effect";
import type { ApiClientError } from "#apiClient.ts";
import { exchangeOutcome } from "#exchangeOutcome.ts";

const LASTING = Duration.minutes(15);
const FEWEST_FAILURES = 3;

interface Outage {
	readonly failures: number;
	readonly reported: boolean;
	readonly since: number;
}

// An app may build a client for each call, so what a source did before is kept outside the clients.
export const Outages = Context.Reference<Map<string, Outage>>("@shivaedev/http/Outages", { defaultValue: () => new Map() });

function isLasting({ failures, reported, since }: Outage, now: number) {
	return !reported && failures >= FEWEST_FAILURES && now - since >= Duration.toMillis(LASTING);
}

const failedAgain = Effect.fnUntraced(function* (source: string, cause: Cause.Cause<ApiClientError>) {
	const outages = yield* Outages;
	const now = yield* Clock.currentTimeMillis;
	const before = outages.get(source) ?? { failures: 0, reported: false, since: now };
	const outage = { ...before, failures: before.failures + 1 };
	const lasting = isLasting(outage, now);
	outages.set(source, { ...outage, reported: outage.reported || lasting });
	if (lasting) {
		yield* Effect.logError(`${source} has been down for more than 15 minutes`, cause);
	}
});

// A short outage puts itself right and people try again, so only one that lasts becomes an error, and only once until the source answers.
export function reportsLastingOutage(source: string) {
	return <A, R>(exchange: Effect.Effect<A, ApiClientError, R>) =>
		Effect.onExit(exchange, (exit) => {
			const outcome = exchangeOutcome(exit)._tag;
			if (outcome === "Success") {
				return Effect.map(Outages, (outages) => outages.delete(source));
			}
			return outcome === "Failure" && Exit.isFailure(exit) ? failedAgain(source, exit.cause) : Effect.void;
		});
}
