import { Effect, Schema } from "effect";
import { MomentRecorder } from "@shivaedev/changes/isAhead.ts";
import type { Key } from "@shivaedev/changes/keys.ts";
import { ReadRecorder } from "@shivaedev/changes/readRecorder.ts";
import type { OpenedHints } from "#adapters/openLiveHints.ts";
import { withRefreshedSession } from "#adapters/withRefreshedSession.ts";
import { newAnswers } from "#newAnswers.ts";
import type { QueryRerun, QuerySubscription } from "#querySubscription.ts";
import { QueryReadDenied } from "#readPolicyErrors.ts";

const isDenied = Schema.is(QueryReadDenied);

// Answers with what the query says now, and leaves the registration on exactly what this run read.
export function openQuery<R>(
	{ keys, refresh, request }: QuerySubscription<unknown, R>,
	read: QueryRerun<unknown, R>,
	{ listen, listenOnly, recordMoment }: Pick<OpenedHints, "listen" | "listenOnly" | "recordMoment">,
) {
	const automatic = request.query.undeclaredReads === true;
	const answers = newAnswers(request);
	let opened = false;
	const run = Effect.gen(function* () {
		const recorded: Key[] = [];
		const value = yield* Effect.provideService(read(request), ReadRecorder, (found, { inferred = false }) =>
			Effect.sync(() => {
				if (automatic || !inferred) {
					recorded.push(...found);
					listen(found);
				}
			}),
		).pipe(Effect.provideService(MomentRecorder, recordMoment));
		listenOnly([...keys, ...recorded]);
		if (automatic && recorded.length === 0) {
			yield* Effect.logWarning(
				`Live query ${request.query.name} declares no reads and recorded no key, so no write reruns it. Mark its raw SQL reads with their keys or declare reads; reads: () => [] states that it reads nothing.`,
			);
		}
		const answer = yield* answers.compare(value);
		opened = true;
		return answer;
	});
	const rerun = withRefreshedSession(refresh, run).pipe(
		Effect.catchIf(isDenied, (denied) =>
			Effect.sync(() => {
				answers.forget();
				return denied;
			}),
		),
	);
	// The call that opened the stream has just looked up its session, and a person it refuses is refused as in any other call.
	return Effect.suspend(() => (opened ? rerun : run));
}
