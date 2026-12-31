import { Effect, Predicate, type Redacted, Schema } from "effect";
import { UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { GoTo } from "@shivaedev/client/ui/GoTo.ts";
import { sends } from "@shivaedev/client/ui/sends.ts";
import { form } from "@shivaedev/form/ui/form.ts";
import { Stack } from "@shivaedev/kit/Stack.ts";
import { actions, refreshSession } from "#account.ts";
import { accountRoutes } from "#accountRoutes.ts";
import { wantedPage } from "#pageAddress.ts";
import { Email, NewPassword } from "#settings/fields.ts";
import { PageLink } from "#signed-out/PageLink.ts";
import type { SignedOutPart } from "#signed-out/screen.ts";
import { OffersMeanwhile } from "#ways/offers.ts";

const Asked = Schema.Struct({ email: Email, wanted: Schema.String });

const LinkForm = form(
	{
		name: "Account.requestPasswordReset",
		payload: Asked,
		run: ({ email, wanted }: typeof Asked.Type) =>
			Effect.flatMap(actions, (own) => Effect.as(own.requestPasswordReset.run({ email, "redirectTo": wanted }), email)),
	},
	(own, { save }) => [own.email("Email", { autocomplete: "email" }), save("Send reset link", "Sending…")],
);

function isSpent(error: unknown) {
	return Predicate.hasProperty(error, "code") && (error.code === "INVALID_TOKEN" || error.code === "TOKEN_EXPIRED");
}

const PasswordForm = form(
	{
		name: "Account.resetPassword",
		payload: Schema.Struct({ newPassword: NewPassword, token: Schema.String }),
		run: Effect.fnUntraced(function* (input: { readonly newPassword: Redacted.Redacted; readonly token: string }) {
			return yield* (yield* actions).resetPassword.run(input).pipe(
				Effect.as("changed" as const),
				Effect.catchIf(isSpent, () => Effect.succeed("spent" as const)),
			);
		}),
	},
	(own, { save }) => [own.newPassword("New password", { autocomplete: "new-password" }), save("Save password")],
);

const Message = UiSchema.TaggedEnum({ Asked: { email: Schema.String }, Chose: { link: Schema.Literals(["changed", "spent"]) }, Refreshed: {} });

const refreshes = sends({ name: "Account.refreshSession", run: (_: undefined) => refreshSession }, { onSuccess: () => Message.Refreshed() });

const back = { label: "Back to sign in", path: "/sign-in" };

// Without the token of a mail it asks where to send one, and says the same for every address, so nobody learns here who has an account. A new
// password ends every session, and then a visitor's page takes the place of this one, so its address remembers how far they were.
export function resetPasswordPage(Screen: SignedOutPart) {
	return Html.component({
		message: Message,
		model: Schema.Struct({ sentTo: Schema.NullOr(Schema.String), spent: Schema.Boolean }),
		name: "ResetPasswordPage",
		props: Schema.Struct(accountRoutes.ResetPassword.search),
		reads: { offers: OffersMeanwhile },
	}).make({
		init: ($) => {
			const start = $.set({ sentTo: null, spent: false });
			return $.props.done === undefined ? start : start.run(refreshes(undefined));
		},
		update: {
			Asked: ($, { email }) => $.set({ sentTo: email, spent: false }),
			Chose: ($, { link }) => {
				const returnTo = wantedPage($.props.returnTo);
				const search = new URLSearchParams({ done: "yes", ...(returnTo === "/" ? {} : { returnTo }) });
				return link === "spent" ? $.set({ sentTo: null, spent: true }) : $.run(GoTo.make({ href: `/reset-password?${search}` }));
			},
			Refreshed: ($) => $.model,
		},
		view: (h, { sentTo, spent }) => {
			const { done, token } = h.props;
			const returnTo = wantedPage(h.props.returnTo);
			if (done !== undefined) {
				return Screen(h, {
					props: {
						page: "ResetPasswordDone",
						returnTo,
						title: "Password changed",
						words: "You are signed out on all your devices. Sign in with your new password.",
					},
					slots: { content: PageLink(h, { props: { label: "Sign in", path: "/sign-in", place: "main" } }) },
				});
			}
			if (spent) {
				const resets = h.reads.offers?.resetsPassword !== false;
				return Screen(h, {
					props: {
						page: "ResetPasswordSpent",
						returnTo,
						title: "This link doesn't work anymore",
						words: "A link works once, for one hour. If you chose a password with it, sign in with that one.",
					},
					slots: {
						content: Stack(h).children(
							resets && PageLink(h, { key: "again", props: { label: "Send a new link", path: "/reset-password", place: "main" } }),
							PageLink(h, { key: "back", props: { ...back, place: resets ? undefined : "main" } }),
						),
					},
				});
			}
			if (token !== undefined) {
				return Screen(h, {
					props: { page: "ResetPassword", returnTo, title: "Choose a new password", words: "This signs you out on all your devices." },
					slots: { content: PasswordForm(h, { onEmit: { Saved: ({ value }) => Message.Chose({ link: value }) }, props: { token } }) },
				});
			}
			if (sentTo !== null) {
				return Screen(h, {
					props: {
						page: "ForgotPasswordSent",
						returnTo,
						title: "Check your inbox",
						words: `If ${sentTo} has an account, a link is on its way. It works once, for one hour.`,
					},
					slots: { content: PageLink(h, { key: "back", props: back }) },
				});
			}
			return Screen(h, {
				props: { page: "ForgotPassword", returnTo, title: "Reset your password", words: "We send you a link to choose a new one." },
				slots: {
					content: Stack(h).children(
						LinkForm(h, { onEmit: { Saved: ({ value }) => Message.Asked({ email: value }) }, props: { wanted: returnTo } }),
						PageLink(h, { key: "back", props: back }),
					),
				},
			});
		},
	});
}
