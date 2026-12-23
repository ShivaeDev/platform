import { Effect } from "effect";

export type Observer<A> = (published: readonly A[]) => Effect.Effect<void>;

export function unobserved(_published: unknown): Effect.Effect<void> {
	return Effect.void;
}
