import { Effect, Predicate, Schema } from "effect";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { PageRegistry } from "@shivaedev/client/ui/visitor.ts";
import { form } from "@shivaedev/form/ui/form.ts";
import { AskedCode, MailedCode } from "@shivaedev/identity/mailedCode.ts";
import { actions } from "#account.ts";
import { Email, Name } from "#settings/fields.ts";

export const sendCode = {
	name: "Account.sendCode",
	run: ({ email }: { readonly email: string }) => Effect.flatMap(actions, (own) => own.sendCode.run({ email })),
};

export const EmailForm = form({ ...sendCode, payload: Schema.Struct({ email: Email }) }, (own, { save }) => [
	own.email("Email", { autocomplete: "email" }),
	save("Send me a code"),
]);

function isNew(error: unknown) {
	return Predicate.hasProperty(error, "code") && error.code === "NAME_NEEDED";
}

// Answers with the code where its owner has no account yet, because the server makes one only for somebody with a name.
export const CodeForm = form(
	{
		name: "Account.signInWithCode",
		payload: Schema.Struct({ asked: AskedCode, code: MailedCode }),
		run: Effect.fnUntraced(function* (given: { readonly asked: AskedCode; readonly code: string }) {
			// Somebody signed in may show that it is still them. Their page then has to hear of the new session, and not only what stands on it.
			return yield* Effect.provideService((yield* actions).signInWithCode.run(given), AtomRegistry.AtomRegistry, yield* PageRegistry).pipe(
				Effect.as(null),
				Effect.catchIf(isNew, () => Effect.succeed(given.code)),
			);
		}),
	},
	(own, { save }, { told }: { readonly told: string }) => [own.code("Code", { autocomplete: "one-time-code", hint: told }), save("Continue")],
);

export const NameForm = form(
	{
		name: "Account.signUpWithCode",
		payload: Schema.Struct({ asked: AskedCode, code: MailedCode, name: Name }),
		run: (input: { readonly asked: AskedCode; readonly code: string; readonly name: string }) =>
			Effect.flatMap(actions, (own) => own.signInWithCode.run(input)),
	},
	(own, { save }) => [own.name("Name", { autocomplete: "name" }), save("Create account")],
);
