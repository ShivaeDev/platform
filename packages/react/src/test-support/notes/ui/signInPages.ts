import { Cause, Effect, Predicate, Schema } from "effect";
import * as Atom from "effect/reactivity/Atom";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { Command, Component, UiAtom, UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { authAnswer } from "@shivaedev/client/ui/authAnswer.ts";
import { page } from "@shivaedev/client/ui/page.ts";
import type { BrowserAuth } from "#test/notes/browserAuth.ts";
import { NotesRoute, Returning } from "#test/notes/ui/Route.ts";
import { textField } from "#test/notes/ui/textField.ts";

const Message = UiSchema.TaggedEnum({ Refused: { why: Schema.String }, SignedIn: {}, Submitted: {}, Typed: { value: Schema.String } });

function why(cause: Cause.Cause<unknown>) {
	const error = Cause.squash(cause);
	return Predicate.isError(error) ? error.message : "";
}

export function signInPages({ signIn }: Pick<BrowserAuth, "signIn">) {
	// Somebody who typed who they are on one of these pages finds it on the other.
	const Name = UiAtom.share(Atom.keepAlive(Atom.make("")), { name: "Name" });
	class SignIn extends Command.Service<SignIn>()("SignIn", { args: { name: Schema.String }, success: Message }) {
		static readonly layer = this.toLayer(
			Effect.map(
				AtomRegistry.AtomRegistry,
				(registry) =>
					({ name }: { readonly name: string }) =>
						authAnswer(signIn, name).pipe(
							Effect.provideService(AtomRegistry.AtomRegistry, registry),
							Effect.matchCause({ onFailure: (cause) => Message.Refused({ why: why(cause) }), onSuccess: () => Message.SignedIn() }),
						),
			),
		);
	}
	const SignInForm = Html.component({
		message: Message,
		model: Schema.Struct({ why: Schema.String }),
		name: "SignInForm",
		props: Schema.Struct({ heading: Schema.String, returnTo: Schema.optional(Schema.String), signsUp: Schema.Boolean }),
		reads: { name: Name },
	})
		.make({
			init: () => ({ why: "" }),
			update: {
				Refused: ($, refused) => $.set({ why: refused.why }),
				SignedIn: ($) => $.model,
				Submitted: ($) => $.set({ why: "" }).run(SignIn.make({ name: $.reads.name })),
				Typed: ($, { value }) => $.run(Name.set(value)),
			},
			view: (h, model) => {
				const { heading, returnTo = "", signsUp } = h.props;
				return h.main(
					h.h1(heading),
					h.form
						.on("submit", Message.Submitted())
						.children(
							textField(h, { id: h.id("name"), label: "Name", onInput: (value) => Message.Typed({ value }), value: h.reads.name }),
							h.button.attr("type", "submit").children("Sign in"),
						),
					h.output.attr("aria-label", "Sign-in").children(model.why),
					signsUp && h.a.attr("href", NotesRoute.SignIn.href({ search: { returnTo } })).children("Already have an account"),
				);
			},
		})
		.pipe(Component.provide(SignIn.layer));
	return {
		SignIn: page("/sign-in", {
			search: Returning,
			title: "Sign in",
			view: (h) => SignInForm(h, { props: { heading: "Sign in", signsUp: false } }),
			who: "signedOut",
		}),
		SignUp: page("/sign-up", {
			search: Returning,
			title: "Create an account",
			view: (h, { search }) => SignInForm(h, { props: { heading: "Create an account", returnTo: search.returnTo, signsUp: true } }),
			who: "signedOut",
		}),
	};
}
