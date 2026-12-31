import { Effect } from "effect";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { queriesFailedWith } from "#queriesFailedWith.ts";

// A query that a warm list or the shell keeps mounted still holds its failure when the page that threw it renders again, so the retry waits for a new
// answer.
export async function rereadFailedQuery(registry: AtomRegistry.AtomRegistry, error: unknown): Promise<boolean> {
	const failed = queriesFailedWith(registry, error);
	await Promise.all(
		failed.map(({ atom }) => {
			registry.refresh(atom);
			return Effect.runPromise(Effect.exit(AtomRegistry.getResult(registry, atom, { suspendOnWaiting: true })));
		}),
	);
	return failed.length > 0;
}
