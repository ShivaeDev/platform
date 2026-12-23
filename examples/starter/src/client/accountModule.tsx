import { createRoute } from "@tanstack/react-router";
import type { ReactElement } from "react";
import { Account } from "@shivaedev/identity/generated/Account.ts";
import { useLeaveSession } from "@shivaedev/react/client/adapters/useSignOut.ts";
import { clientModule } from "@shivaedev/react/client/module.ts";
import { useSessionRecheck } from "@shivaedev/react/client/sessionBoundary.ts";
import { AccountScreen } from "#client/AccountScreen.tsx";
import { ForgotPassword } from "#client/ForgotPassword.tsx";
import { type LoginMode, LoginScreen } from "#client/LoginScreen.tsx";
import { ResetPassword } from "#client/ResetPassword.tsx";

export const accountModule = clientModule({ account: Account }, ({ account }) => ({
	routes: (root) => {
		const signIn = createRoute({
			component: (): ReactElement => (
				<LoginScreen
					auth={root.useRouteContext().auth}
					initialMode={signIn.useSearch().mode ?? "sign-in"}
					onAuthenticated={useSessionRecheck()}
					returnTo={signIn.useSearch().returnTo}
				/>
			),
			getParentRoute: () => root,
			path: "/sign-in",
			validateSearch: (search: Record<string, unknown>): { readonly mode?: LoginMode; readonly returnTo?: string } => ({
				...(search.mode === "sign-up" ? { mode: "sign-up" } : {}),
				...(typeof search.returnTo === "string" ? { returnTo: search.returnTo } : {}),
			}),
		});
		const forgotPassword = createRoute({
			component: (): ReactElement => <ForgotPassword auth={root.useRouteContext().auth} />,
			getParentRoute: () => root,
			path: "/forgot-password",
		});
		const resetPassword = createRoute({
			component: (): ReactElement => <ResetPassword auth={root.useRouteContext().auth} token={resetPassword.useSearch().token} />,
			getParentRoute: () => root,
			path: "/reset-password",
			validateSearch: (search: Record<string, unknown>) => ({ token: typeof search.token === "string" ? search.token : "" }),
		});
		const accountPage = createRoute({
			component: (): ReactElement => {
				const leaving = useLeaveSession();
				const handleDeleted = useSessionRecheck();
				// The server ends the session during the deletion, so a session check can find it gone before the request answers; marking first lands either way on the marketing home, as a sign-out does.
				return (
					<AccountScreen
						auth={root.useRouteContext().auth}
						client={{ ...account, delete: { ...account.delete, run: (input) => leaving(account.delete.run(input)) } }}
						onDeleted={handleDeleted}
					/>
				);
			},
			getParentRoute: () => root,
			path: "/account",
			staticData: { signedIn: true },
		});
		return [signIn, forgotPassword, resetPassword, accountPage];
	},
}));
