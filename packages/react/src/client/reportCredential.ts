import { Effect, Exit, Fiber, Option } from "effect";
import type { NamedHost } from "@shivaedev/contract/namedHost.ts";

const LOOKUP_LIMIT = "3 seconds";
const REUSED_FOR = "10 seconds";

const lookups = new WeakMap<NamedHost, Effect.Effect<string | null>>();

function boundedLookup(bearerToken: Effect.Effect<string | null>) {
	let running: Fiber.Fiber<string | null> | undefined;
	return Effect.gen(function* () {
		const stillRunning = yield* Effect.sync(() => running?.pollUnsafe() === undefined);
		if (running === undefined || !stillRunning) {
			running = yield* Effect.forkDetach(bearerToken, { startImmediately: true });
		}
		const answer = yield* Fiber.await(running).pipe(Effect.timeoutOption(LOOKUP_LIMIT));
		if (Option.isSome(answer) && Exit.isSuccess(answer.value)) {
			return answer.value.value;
		}
		yield* Effect.logWarning(`The host's bearerToken failed or took longer than ${LOOKUP_LIMIT}; this error report is sent without a credential.`);
		return null;
	});
}

// A lookup may raise errors of its own, which are reported too. Reusing its answer keeps those reports from starting lookups that raise more.
export const reportCredential = Effect.fnUntraced(function* (host: NamedHost) {
	if (host.bearerToken === null) {
		return null;
	}
	const lookup = lookups.get(host) ?? (yield* Effect.cachedWithTTL(boundedLookup(host.bearerToken), REUSED_FOR));
	lookups.set(host, lookup);
	return yield* lookup;
});
