import { Schema } from "effect";
import type { View } from "effect/ui";

// What stands on the page right now, so an app words and draws each of them by its name.
export const SignedOutPage = Schema.Literals([
	"ConfirmEmail",
	"ConfirmEmailApproved",
	"ConfirmEmailForeign",
	"ConfirmEmailSignIn",
	"ConfirmEmailSpent",
	"ConfirmEmailUnanswered",
	"ForgotPassword",
	"ForgotPasswordSent",
	"ResetPassword",
	"ResetPasswordDone",
	"ResetPasswordSpent",
	"SignIn",
	"SignInCode",
	"SignInName",
	"SignInUnconfirmed",
	"SignUp",
	"SignUpSent",
]);
export type SignedOutPage = typeof SignedOutPage.Type;

export interface SignedOutScreen {
	readonly content: View.Content<never>;
	readonly page: SignedOutPage;
	// The page that the person asked for before they had to sign in.
	readonly returnTo: string;
	readonly title: string;
}
