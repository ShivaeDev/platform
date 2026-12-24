import { createRoute } from "@tanstack/react-router";
import type { ReactElement } from "react";
import { Account } from "@shivaedev/identity/generated/Account.ts";
import { clientModule } from "@shivaedev/react/client/module.ts";
import { useSessionRecheck } from "@shivaedev/react/client/sessionBoundary.ts";
import { AccountScreen } from "#client/AccountScreen.tsx";
import { ForgotPassword } from "#client/ForgotPassword.tsx";
import { LoginScreen } from "#client/LoginScreen.tsx";
import { ResetPassword } from "#client/ResetPassword.tsx";

function returnSearch({ returnTo }: Record<string, unknown>): { readonly returnTo?: string } {
	return typeof returnTo === "string" ? { returnTo } : {};
}

export const accountModule = clientModule({ account: Account }, () => ({
	routes: (root) => {
		const signIn = createRoute({
			component: (): ReactElement => <LoginScreen onAuthenticated={useSessionRecheck()} returnTo={signIn.useSearch().returnTo} />,
			getParentRoute: () => root,
			path: "/sign-in",
			staticData: { signedOut: true, title: "Sign in" },
			validateSearch: returnSearch,
		});
		const signUp = createRoute({
			component: (): ReactElement => (
				<LoginScreen initialMode="sign-up" onAuthenticated={useSessionRecheck()} returnTo={signUp.useSearch().returnTo} />
			),
			getParentRoute: () => root,
			path: "/sign-up",
			staticData: { signedOut: true, title: "Create an account" },
			validateSearch: returnSearch,
		});
		const forgotPassword = createRoute({
			component: ForgotPassword,
			getParentRoute: () => root,
			path: "/forgot-password",
			staticData: { signedOut: true, title: "Forgot your password?" },
		});
		const resetPassword = createRoute({
			component: (): ReactElement => <ResetPassword token={resetPassword.useSearch().token} />,
			getParentRoute: () => root,
			path: "/reset-password",
			staticData: { title: "Reset password" },
			validateSearch: (search: Record<string, unknown>) => ({ token: typeof search.token === "string" ? search.token : "" }),
		});
		const accountPage = createRoute({
			component: AccountScreen,
			getParentRoute: () => root,
			path: "/account",
			staticData: { signedIn: true, title: "Your account" },
		});
		return [signIn, signUp, forgotPassword, resetPassword, accountPage];
	},
}));
