import { Effect, Redacted, Schema } from "effect";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { Command, Component, UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import type { Auth } from "@shivaedev/client/adapters/makeAuth.ts";

const Fields = { email: Schema.String, password: Schema.String };
const Message = UiSchema.TaggedEnum({
	Answered: {},
	Submitted: {},
	TypedEmail: { value: Schema.String },
	TypedPassword: { value: Schema.String },
});

export function signInPage({ actions }: Auth) {
	class SignIn extends Command.Service<SignIn>()("SignIn", { args: Fields, success: Message }) {
		static readonly layer = this.toLayer(
			Effect.map(
				AtomRegistry.AtomRegistry,
				(registry) =>
					({ email, password }: { readonly email: string; readonly password: string }) =>
						actions.signIn
							.run({ email, password: Redacted.make(password) })
							.pipe(Effect.provideService(AtomRegistry.AtomRegistry, registry), Effect.ignore, Effect.as(Message.Answered())),
			),
		);
	}
	return Html.component({ message: Message, model: Schema.Struct(Fields), name: "SignInPage" })
		.make({
			init: () => ({ email: "", password: "" }),
			update: {
				Answered: ($) => $.model,
				Submitted: ($) => $.run(SignIn.make($.model)),
				TypedEmail: ($, { value }) => $.evolve({ email: value }),
				TypedPassword: ($, { value }) => $.evolve({ password: value }),
			},
			view: (h, { email, password }) => {
				const emailInput = h.input.attr("type", "email").value(email);
				const passwordInput = h.input.attr("type", "password").value(password);
				return h.main(
					h.h1("Sign in"),
					h.form.on("submit", Message.Submitted()).children(
						h.label(
							"Email ",
							emailInput.on("input", ({ value }) => Message.TypedEmail({ value })),
						),
						h.label(
							"Password ",
							passwordInput.on("input", ({ value }) => Message.TypedPassword({ value })),
						),
						h.button.attr("type", "submit").children("Sign in"),
					),
				);
			},
		})
		.pipe(Component.provide(SignIn.layer));
}
