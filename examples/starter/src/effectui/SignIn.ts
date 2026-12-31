import { Effect, Option, Redacted, Schema } from "effect";
import { Command, Head, UiSchema, Validation } from "effect/ui";
import { Html } from "effect/ui/html";
import { type Auth, wordsOf } from "#effectui/platform.ts";
import { buttonClass, textField } from "#effectui/ui.ts";

const SignInForm = Validation.make({
	email: { required: "Enter your email" },
	password: { required: "Enter your password", value: Schema.Redacted(Schema.String) },
});

const Message = UiSchema.TaggedEnum({
	ChangedEmail: { value: Schema.String },
	ChangedPassword: { value: Schema.Redacted(Schema.String) },
	FailedSignIn: { message: Schema.String },
	SignedIn: {},
	SubmittedForm: {},
});
export const SignInEvents = UiSchema.TaggedEnum({ SignedIn: {} });

export function signIn(auth: Auth) {
	const Enter = Command.make("SignIn", { args: { email: Schema.String, password: Schema.Redacted(Schema.String) } }, (input) =>
		auth.signIn
			.run(input)
			.pipe(Effect.match({ onFailure: (error) => Message.FailedSignIn({ message: wordsOf(error) }), onSuccess: () => Message.SignedIn() })),
	);
	return Html.component({
		events: SignInEvents,
		message: Message,
		model: Schema.Struct({ form: SignInForm.State }),
		name: "SignIn",
	}).make({
		head: () => [Head.title("Sign in")],
		init: () => ({ form: SignInForm.init({ email: "", password: Redacted.make("") }) }),
		update: {
			ChangedEmail: ($, { value }) => $.evolve({ form: SignInForm.change("email", value) }),
			ChangedPassword: ($, { value }) => $.evolve({ form: SignInForm.change("password", value) }),
			FailedSignIn: ($, { message }) => $.evolve({ form: SignInForm.reject({ password: [message] }) }),
			SignedIn: ($) => $.emit(SignInEvents.SignedIn()),
			SubmittedForm: ($) => {
				const form = SignInForm.submit($.model.form);
				return Option.match(SignInForm.validate(form).value, {
					onNone: () => ({ form }),
					onSome: (input) => $.set({ form }).run(Enter.make(input)),
				});
			},
		},
		view: (h, { form }) => {
			const { email, password } = SignInForm.validate(form).fields;
			const saving = h.isRunning(Enter);
			return h.main.class("mx-auto w-full max-w-md space-y-6 px-4 py-12").children(
				h.h1.class("text-3xl font-semibold").children("Sign in"),
				h.form
					.attr("novalidate", "")
					.class("space-y-4")
					.on("submit", Message.SubmittedForm())
					.children(
						textField(h, {
							attrs: { autocomplete: "email", type: "email" },
							field: email,
							label: "Email",
							name: "email",
							onInput: (value) => Message.ChangedEmail({ value }),
						}),
						textField(h, {
							attrs: { autocomplete: "current-password", type: "password" },
							field: { ...password, value: Redacted.value(password.value) },
							label: "Password",
							name: "password",
							onInput: (value) => Message.ChangedPassword({ value: Redacted.make(value) }),
						}),
						h.button
							.attr("type", "submit")
							.class(buttonClass("default", "w-full"))
							.disabled(saving)
							.children(saving ? "Please wait…" : "Sign in"),
					),
			);
		},
	});
}
