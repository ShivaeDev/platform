import { Cause, Effect } from "effect";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { landing, leaving, PageRegistry, type VisitorAuth } from "#ui/visitor.ts";

// Runs what makes the server end the session, and then lets the page know. The page may hear of the end before the answer arrives and take
// this away with it, so what somebody finds afterwards is written down first. Only a refusal takes it back.
export const endsSession = Effect.fnUntraced(function* <A, E, R>(
	{ session }: Pick<VisitorAuth, "session">,
	ending: Effect.Effect<A, E, R>,
	says?: string,
) {
	const page = yield* PageRegistry;
	function leaves(message: string | undefined, is: boolean) {
		return Effect.sync(() => {
			page.set(landing, message);
			page.set(leaving, is);
		});
	}
	const ended = Effect.onError(ending, (cause) => (Cause.hasInterruptsOnly(cause) ? Effect.void : leaves(undefined, false)));
	yield* leaves(says, true);
	const answer = yield* ended;
	yield* Effect.uninterruptible(Effect.ignore(Effect.provideService(session.end, AtomRegistry.AtomRegistry, page)));
	return answer;
});
