import { Effect, Schema } from "effect";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { Command } from "effect/ui";
import { authAnswer } from "#ui/authAnswer.ts";
import { leaving, PageRegistry, type VisitorAuth } from "#ui/visitor.ts";

// Any component runs it. The person's page stays until the server has signed them out, and a refusal leaves everything as it was.
export class SignOut extends Command.Service<SignOut>()("SignOut", { error: Schema.Literal("stillSignedIn"), success: Schema.Void }) {
	static readonly for = ({ actions, session }: VisitorAuth) =>
		this.toLayer(
			Effect.map(
				PageRegistry,
				(registry) => () =>
					Effect.gen(function* () {
						yield* authAnswer(actions.signOut, undefined);
						registry.set(leaving, true);
						// The server's answer to a sign-out already says that nobody is signed in.
						yield* session.end;
					}).pipe(
						Effect.provideService(AtomRegistry.AtomRegistry, registry),
						Effect.mapError(() => "stillSignedIn" as const),
					),
			),
		);
}
