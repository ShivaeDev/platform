import { Effect, Schema } from "effect";
import { UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { form } from "@shivaedev/form/ui/form.ts";
import { Stack } from "@shivaedev/kit/Stack.ts";
import { actions } from "#account.ts";
import { accountRoutes } from "#accountRoutes.ts";
import { wantedPage } from "#pageAddress.ts";
import { Email, Name, NewPassword } from "#settings/fields.ts";
import type { codePage } from "#signed-out/codePage.ts";
import { Inbox } from "#signed-out/Inbox.ts";
import { PageLink } from "#signed-out/PageLink.ts";
import type { SignedOutPart } from "#signed-out/screen.ts";
import { OffersMeanwhile } from "#ways/offers.ts";
import { ProviderButtons } from "#ways/ProviderButtons.ts";
import { ProviderRefusal } from "#ways/ProviderRefusal.ts";

const Newcomer = Schema.Struct({ email: Email, name: Name, password: NewPassword, wanted: Schema.String });

const signUp = {
	name: "Account.signUp",
	payload: Newcomer,
	// Answers with the address that has to be confirmed first, where the server asks for that.
	run: Effect.fnUntraced(function* ({ wanted, ...typed }: typeof Newcomer.Type) {
		const { signedIn } = yield* (yield* actions).signUp.run({ ...typed, "callbackURL": wanted });
		return signedIn ? null : typed.email;
	}),
};

const Form = form(signUp, (own, { save }) => [
	own.name("Name", { autocomplete: "name" }),
	own.email("Email", { autocomplete: "email" }),
	own.password("Password", { autocomplete: "new-password" }),
	save("Create account"),
]);

const Message = UiSchema.TaggedEnum({ Left: {}, SavedForm: { unconfirmed: Schema.NullOr(Schema.String) } });

export function signUpPage(Screen: SignedOutPart, WithCode: ReturnType<typeof codePage>) {
	return Html.component({
		message: Message,
		model: Schema.Struct({ unconfirmed: Schema.NullOr(Schema.String) }),
		name: "SignUpPage",
		props: Schema.Struct(accountRoutes.SignUp.search),
		reads: { offers: OffersMeanwhile },
	}).make({
		init: () => ({ unconfirmed: null }),
		update: { Left: () => ({ unconfirmed: null }), SavedForm: (_, { unconfirmed }) => ({ unconfirmed }) },
		view: (h, { unconfirmed }) => {
			const returnTo = wantedPage(h.props.returnTo);
			const codes = h.reads.offers?.codes;
			if (codes) {
				return WithCode(h, { returnTo, signUp: codes.signUp });
			}
			if (unconfirmed !== null) {
				return Screen(h, {
					props: {
						page: "SignUpSent",
						returnTo,
						title: "Check your inbox",
						words: `We sent a link to ${unconfirmed}. Open it to finish your account.`,
					},
					slots: {
						content: Stack(h).children(
							Inbox(h, { onEmit: { Left: () => Message.Left() }, props: { email: unconfirmed, wanted: returnTo } }),
							// Whoever opens the mail on their phone goes on here as well.
							PageLink(h, { props: { label: "Sign in", path: "/sign-in" } }),
						),
					},
				});
			}
			return Screen(h, {
				props: { page: "SignUp", returnTo, title: "Create an account" },
				slots: {
					content: Stack(h).children(
						ProviderRefusal(h, {}),
						h.reads.offers?.password !== false && Form(h, { onDone: (email) => Message.SavedForm({ unconfirmed: email }), wanted: returnTo }),
						ProviderButtons(h, {}),
						PageLink(h, { props: { label: "I have an account", path: "/sign-in" } }),
					),
				},
			});
		},
	});
}
