import { Effect, Option, Schema } from "effect";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import * as Atom from "effect/reactivity/Atom";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { PageRegistry } from "@shivaedev/client/ui/visitor.ts";
import { isTransientFailure } from "@shivaedev/errors/taxonomy.ts";
import type { AccountAuth } from "#AccountAuth.ts";

export const ConfirmationAnswer = Schema.Struct({
	// Whom a new link can be sent to.
	email: Schema.NullOr(Schema.String),
	stage: Schema.Literals(["approved", "confirmed", "spent", "unanswered"]),
});
export type ConfirmationAnswer = typeof ConfirmationAnswer.Type;

export interface Link {
	readonly approves: boolean;
	readonly token: string;
}

// A link works once. One that signs somebody in replaces the page that asked, and the next page finds the answer here instead of asking again.
const answers = Atom.family((_token: string) => Atom.keepAlive(Atom.make<ConfirmationAnswer | undefined>(undefined)));

export function confirmationAnswer({ actions: { confirmEmail }, session }: AccountAuth) {
	return Effect.fnUntraced(function* ({ approves, token }: Link) {
		const page = yield* PageRegistry;
		const known = page.get(answers(token));
		if (known !== undefined) {
			return known;
		}
		function answered(reached: ConfirmationAnswer["stage"]): ConfirmationAnswer {
			const user = Option.getOrUndefined(AsyncResult.value(page.get(session.atom)))?.user;
			return { email: user?.emailVerified === false ? user.email : null, stage: reached };
		}
		if (token === "" || confirmEmail === undefined) {
			return answered("spent");
		}
		const stage = yield* Effect.match(confirmEmail.run({ token }), {
			onFailure: (error) => (isTransientFailure(error) ? "unanswered" : "spent"),
			onSuccess: () => (approves ? "approved" : "confirmed"),
		});
		const found = answered(stage);
		if (stage === "confirmed") {
			page.set(answers(token), found);
			yield* Effect.ignore(Effect.provideService(session.refresh, AtomRegistry.AtomRegistry, page));
		}
		return found;
	});
}
