import type { Route, View } from "effect/ui";
import type { Html } from "effect/ui/html";
import type { NeedsAuth } from "@shivaedev/client/ui/needs.ts";
import type { Page } from "@shivaedev/client/ui/pages.ts";
import type { SendCommand } from "@shivaedev/client/ui/SendCommand.ts";
import type { AccountRoutes, RouteOf } from "#accountRoutes.ts";
import type { FittingRoutes } from "#FittingRoutes.ts";
import { codePage } from "#signed-out/codePage.ts";
import { confirmEmailPage } from "#signed-out/confirmEmailPage.ts";
import { resetPasswordPage } from "#signed-out/resetPasswordPage.ts";
import { type AnyFrame, plainFrame, type SignedOutFrame, signedOutScreen } from "#signed-out/screen.ts";
import { signInPage } from "#signed-out/signInPage.ts";
import { signUpPage } from "#signed-out/signUpPage.ts";

type AccountPages<TRoutes, R> = {
	readonly [K in AccountRoutes["_tag"] & keyof TRoutes]: Page<RouteOf<K>, Exclude<R, SendCommand> | NeedsAuth>;
};

interface Routes<TRoutes> {
	readonly routes: TRoutes;
}

// A page for each of `accountRoutes` that the app has, in the look that `frame` gives them. What the server offers decides how
// people sign in, and the routes decide where the pages lead.
export function accountPages<TRoutes extends Record<string, Route.Any>>(app: FittingRoutes<TRoutes> & Routes<TRoutes>): AccountPages<TRoutes, never>;
export function accountPages<TRoutes extends Record<string, Route.Any>, C extends View.Content<never, unknown>>(
	app: FittingRoutes<TRoutes> & Routes<TRoutes>,
	frame: SignedOutFrame<C>,
): AccountPages<TRoutes, View.Requirements<C>>;
export function accountPages({ routes }: Routes<Record<string, Route.Any>>, frame: AnyFrame = plainFrame): unknown {
	const Screen = signedOutScreen(frame);
	const ConfirmEmail = confirmEmailPage(Screen);
	const ResetPassword = resetPasswordPage(Screen);
	const WithCode = codePage(Screen);
	const SignIn = signInPage(Screen, WithCode, { resets: "ResetPassword" in routes, signUp: "SignUp" in routes });
	const SignUp = signUpPage(Screen, WithCode);
	type H = Html.H<never>;
	const pages = {
		// Whoever is signed in reaches the pages behind a mailed link too, or a person who came with a provider could never choose a password.
		ConfirmEmail: { audience: "anybody", view: (h: H, { search }: RouteOf<"ConfirmEmail">) => ConfirmEmail(h, search) },
		ResetPassword: {
			audience: "anybody",
			view: (h: H, { search }: RouteOf<"ResetPassword">) => ResetPassword(h, { ...search, key: search.token ?? "asks" }),
		},
		SignIn: { audience: "signedOut", view: (h: H, { search }: RouteOf<"SignIn">) => SignIn(h, { props: search }) },
		SignUp: { audience: "signedOut", view: (h: H, { search }: RouteOf<"SignUp">) => SignUp(h, { props: search }) },
	};
	return Object.fromEntries(Object.entries(pages).filter(([name]) => name in routes));
}
