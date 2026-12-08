import { Effect } from "effect";

export type Publish<A, R = never> = (changes: readonly A[]) => Effect.Effect<void, unknown, R>;

export function publisher<A, R>(name: string): (sink: Publish<A, R>, changes: readonly A[]) => Effect.Effect<void, never, R> {
	return Effect.fn("Changes.publish")(function* (sink: Publish<A, R>, changes: readonly A[]) {
		yield* Effect.annotateCurrentSpan({ "changes.channel": name, "changes.count": changes.length });
		yield* Effect.catchCause(
			Effect.suspend(() => sink(changes)),
			(cause) =>
				Effect.andThen(
					Effect.annotateCurrentSpan("changes.published", false),
					Effect.logError("Changes.publish failed after the changes were committed; the committed result stands", cause),
				).pipe(Effect.annotateLogs({ changes: changes.length, channel: name })),
		);
	}, Effect.uninterruptible);
}
