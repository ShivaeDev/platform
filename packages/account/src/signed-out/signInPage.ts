import { Effect, Schema } from "effect";
import { UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { BadRequest, PreconditionFailed } from "@shivaedev/errors/taxonomy.ts";
import { form } from "@shivaedev/form/ui/form.ts";
import { Stack } from "@shivaedev/kit/Stack.ts";
import { actions } from "#account.ts";
import { accountRoutes } from "#accountRoutes.ts";
import { wantedPage } from "#pageAddress.ts";
import { CurrentPassword, Email } from "#settings/fields.ts";
import type { codePage } from "#signed-out/codePage.ts";
import { Inbox } from "#signed-out/Inbox.ts";
import { PageLink } from "#signed-out/PageLink.ts";
import type { SignedOutPart } from "#signed-out/screen.ts";
import { OffersMeanwhile } from "#ways/offers.ts";
import { ProviderButtons } from "#ways/ProviderButtons.ts";
import { ProviderRefusal } from "#ways/ProviderRefusal.ts";

const Credentials = Schema.Struct({ email: Email, password: CurrentPassword });

const signIn = {
	name: "Account.signIn",
	payload: Credentials,
	run: Effect.fnUntraced(function* (typed: typeof Credentials.Type) {
		return yield* (yield* actions).signIn.run(typed).pipe(
			Effect.as(null),
			Effect.catchIf(
				(error) => error instanceof PreconditionFailed,
				() => Effect.succeed(typed.email),
			),
			// The server doesn't say which of the two is wrong. The words belong beside the form and not in the corner of the page.
			Effect.mapError((error) =>
				error instanceof BadRequest && error.field === undefined ? new BadRequest({ field: "password", message: error.message }) : error,
			),
		);
	}),
};

const Form = form(signIn, (own, { h, save }, { resets }: { readonly resets: boolean }) => [
	own.email("Email", { autocomplete: "email" }),
	own.password("Password", { autocomplete: "current-password" }),
	resets && PageLink(h, { props: { label: "Forgot your password?", path: "/reset-password", place: "end" } }),
	save("Sign in"),
]);

const Message = UiSchema.TaggedEnum({ Left: {}, SavedForm: { unconfirmed: Schema.NullOr(Schema.String) } });

export interface Leads {
	// An app without a page to choose a new password likely has no passwords, so its form waits until the server says that it has.
	readonly resets: boolean;
	readonly signUp: boolean;
}

export function signInPage(Screen: SignedOutPart, WithCode: ReturnType<typeof codePage>, { resets, signUp }: Leads) {
	return Html.component({
		message: Message,
		model: Schema.Struct({ unconfirmed: Schema.NullOr(Schema.String) }),
		name: "SignInPage",
		props: Schema.Struct(accountRoutes.SignIn.search),
		reads: { offers: OffersMeanwhile },
	}).make({
		init: () => ({ unconfirmed: null }),
		update: { Left: () => ({ unconfirmed: null }), SavedForm: (_, { unconfirmed }) => ({ unconfirmed }) },
		view: (h, { unconfirmed }) => {
			const { offers } = h.reads;
			const returnTo = wantedPage(h.props.returnTo);
			const codes = offers?.codes;
			if (codes) {
				return WithCode(h, { returnTo, signUp: codes.signUp });
			}
			if (unconfirmed !== null) {
				return Screen(h, {
					props: { page: "SignInUnconfirmed", returnTo, title: "Confirm your email first", words: `Open the link that we sent to ${unconfirmed}.` },
					slots: { content: Inbox(h, { onEmit: { Left: () => Message.Left() }, props: { email: unconfirmed, wanted: returnTo } }) },
				});
			}
			const hasPasswords = resets ? offers?.password !== false : offers?.password === true;
			return Screen(h, {
				props: { page: "SignIn", returnTo, title: "Sign in" },
				slots: {
					content: Stack(h).children(
						ProviderRefusal(h, {}),
						hasPasswords
							&& Form(h, { onDone: (email) => Message.SavedForm({ unconfirmed: email }), resets: resets && offers?.resetsPassword !== false }),
						ProviderButtons(h, {}),
						signUp && PageLink(h, { props: { label: "Create an account", path: "/sign-up" } }),
					),
				},
			});
		},
	});
}
