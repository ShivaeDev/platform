import { Effect, Option, Predicate, Schema } from "effect";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import * as Atom from "effect/reactivity/Atom";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { appAuth } from "@shivaedev/client/ui/runningApp.ts";
import { PageRegistry } from "@shivaedev/client/ui/visitor.ts";
import { isTransientFailure } from "@shivaedev/errors/taxonomy.ts";

export const ConfirmationAnswer = Schema.Struct({
	sendsTo: Schema.NullOr(Schema.String),
	stage: Schema.Literals(["approved", "confirmed", "foreign", "signIn", "spent", "unanswered"]),
});
export type ConfirmationAnswer = typeof ConfirmationAnswer.Type;

export interface Link {
	readonly approves: boolean;
	readonly token: string;
}

// A link works once. One that signs somebody in replaces the page that asked, so that page stays as it is, and the next one finds the
// answer here instead of asking again.
const answers = Atom.family((_token: string) => Atom.keepAlive(Atom.make<ConfirmationAnswer | undefined>(undefined)));

function failedAs(error: unknown) {
	const code = Predicate.hasProperty(error, "code") ? error.code : undefined;
	if (code === "INVALID_USER") {
		return "foreign";
	}
	if (code === "SIGN_IN_TO_CONFIRM") {
		return "signIn";
	}
	return isTransientFailure(error) ? "unanswered" : "spent";
}

export const confirmationAnswer = Effect.fnUntraced(function* ({ approves, token }: Link) {
	const page = yield* PageRegistry;
	const {
		actions: { confirmEmail },
		session,
	} = yield* appAuth;
	// Whom the device remembers may be signed out by now, and then a visitor's page takes the place of this one.
	yield* Effect.exit(AtomRegistry.getResult(page, session.atom, { suspendOnWaiting: true }));
	const known = page.get(answers(token));
	if (known !== undefined) {
		return known;
	}
	function signedIn() {
		return Option.getOrUndefined(AsyncResult.value(page.get(session.atom)))?.user;
	}
	function answered(reached: ConfirmationAnswer["stage"]): ConfirmationAnswer {
		const user = signedIn();
		return { sendsTo: user?.emailVerified === false ? user.email : null, stage: reached };
	}
	if (token === "") {
		return answered("spent");
	}
	const stage = yield* Effect.match(confirmEmail.run({ token }), {
		onFailure: failedAs,
		onSuccess: () => (approves ? "approved" : "confirmed"),
	});
	const found = answered(stage);
	if (stage === "confirmed") {
		page.set(answers(token), found);
		const before = signedIn()?.id;
		yield* Effect.ignore(Effect.provideService(session.refresh, AtomRegistry.AtomRegistry, page));
		if (signedIn()?.id !== before) {
			return yield* Effect.never;
		}
	}
	return found;
});
