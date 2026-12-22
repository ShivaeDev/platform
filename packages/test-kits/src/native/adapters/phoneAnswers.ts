import { Effect, Stream, SubscriptionRef } from "effect";

// A phone answers only after the page went on, so what an app has to do at once cannot wait for an answer. `pending` says true while a
// call waits, or from the host's answer until the app calls the phone again or reports what it refused, while it decides about it, for the
// `pending` of a screenDriver.
export const phoneAnswers = Effect.gen(function* () {
	const work = yield* SubscriptionRef.make({ calls: 0, deciding: false });
	function change(next: Partial<typeof work.value>) {
		Effect.runSync(SubscriptionRef.update(work, (before) => ({ ...before, ...next })));
	}
	return {
		answers: async <A>(answer: () => A): Promise<A> => {
			change({ calls: work.value.calls + 1, deciding: false });
			try {
				await new Promise((resolve) => {
					setTimeout(resolve);
				});
				return answer();
			} finally {
				// The next call of the same step starts before this, so a step counts as one wait.
				setTimeout(() => change({ calls: work.value.calls - 1 }));
			}
		},
		decides: (deciding: boolean) => change({ deciding }),
		pending: SubscriptionRef.changes(work).pipe(Stream.map(({ calls, deciding }) => calls > 0 || deciding)),
	};
});
