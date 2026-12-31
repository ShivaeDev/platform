import { Effect, Schema } from "effect";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { Command } from "effect/ui";
import type { AppPart } from "#ui/AppPart.ts";
import { authAnswer } from "#ui/authAnswer.ts";
import { endsSession } from "#ui/endsSession.ts";
import { PageRegistry, type VisitorAuth } from "#ui/visitor.ts";

const PARTS_LIMIT = "5 seconds";

function endParts(parts: readonly AppPart[]) {
	return Effect.forEach(
		parts.flatMap(({ beforeSignOut }) => beforeSignOut ?? []),
		(ending) => Effect.ignore(Effect.timeout(authAnswer(ending, undefined), PARTS_LIMIT)),
		{ concurrency: "unbounded", discard: true },
	);
}

class StillSignedIn extends Schema.TaggedError<StillSignedIn>()("StillSignedIn", {}) {
	override readonly message = "Could not sign out. Try again.";
}

// Any component of a person's page runs it. The page stays until the server has signed them out, and a refusal leaves everything as it was.
export class SignOut extends Command.Service<SignOut>()("SignOut", { error: StillSignedIn, success: Schema.Void }) {
	static readonly for = ({ actions, session }: VisitorAuth, parts: readonly AppPart[]) =>
		this.toLayer(
			Effect.gen(function* () {
				const page = yield* PageRegistry;
				const person = yield* AtomRegistry.AtomRegistry;
				const signedOut = Effect.provideService(authAnswer(actions.signOut, undefined), AtomRegistry.AtomRegistry, page);
				const ends = endsSession({ session }, signedOut).pipe(
					Effect.provideService(PageRegistry, page),
					Effect.mapError(() => new StillSignedIn()),
					Effect.asVoid,
				);
				// The page that runs this goes with the session, and must not take the end of it along.
				const startsAgain = Effect.sync(() => {
					for (const query of parts.flatMap(({ warm }) => warm ?? [])) {
						person.refresh(query);
					}
				});
				return () =>
					Effect.uninterruptible(
						Effect.andThen(
							Effect.provideService(endParts(parts), AtomRegistry.AtomRegistry, person),
							Effect.tapError(ends, () => startsAgain),
						),
					);
			}),
		);
}
