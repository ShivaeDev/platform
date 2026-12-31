import { Effect, Schema } from "effect";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { Command } from "effect/ui";
import type { AppPart } from "#ui/AppPart.ts";
import { authAnswer } from "#ui/authAnswer.ts";
import { leaving, PageRegistry, type VisitorAuth } from "#ui/visitor.ts";

const PARTS_LIMIT = "5 seconds";

function endParts(parts: readonly AppPart[]) {
	return Effect.forEach(
		parts.flatMap(({ beforeSignOut }) => beforeSignOut ?? []),
		(ending) => Effect.ignore(Effect.timeout(authAnswer(ending, undefined), PARTS_LIMIT)),
		{ concurrency: "unbounded", discard: true },
	);
}

// Any component of a person's page runs it. The page stays until the server has signed them out, and a refusal leaves everything as it was.
export class SignOut extends Command.Service<SignOut>()("SignOut", { error: Schema.Literal("stillSignedIn"), success: Schema.Void }) {
	static readonly for = ({ actions, session }: VisitorAuth, parts: readonly AppPart[]) =>
		this.toLayer(
			Effect.gen(function* () {
				const page = yield* PageRegistry;
				const person = yield* AtomRegistry.AtomRegistry;
				const ends = Effect.gen(function* () {
					yield* authAnswer(actions.signOut, undefined);
					page.set(leaving, true);
					yield* session.end;
				}).pipe(
					Effect.provideService(AtomRegistry.AtomRegistry, page),
					Effect.mapError(() => "stillSignedIn" as const),
				);
				// The page that runs this goes with the session, and must not take the end of it along.
				return () => Effect.uninterruptible(Effect.andThen(Effect.provideService(endParts(parts), AtomRegistry.AtomRegistry, person), ends));
			}),
		);
}
