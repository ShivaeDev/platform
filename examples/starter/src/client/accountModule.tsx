import { createRoute } from "@tanstack/react-router";
import type { ReactElement } from "react";
import { Account } from "@shivaedev/identity/generated/Account.ts";
import { useLeaveSession } from "@shivaedev/react/client/adapters/useSignOut.ts";
import { clientModule } from "@shivaedev/react/client/module.ts";
import { useSessionRecheck } from "@shivaedev/react/client/sessionBoundary.ts";
import { AccountScreen } from "#client/AccountScreen.tsx";
import { type LoginMode, LoginScreen } from "#client/LoginScreen.tsx";
import { ResetPassword } from "#client/ResetPassword.tsx";

export const accountModule = clientModule({ account: Account }, ({ account }) => ({
	routes: (root) => {
		const signIn = createRoute({
			component: (): ReactElement => (
				<LoginScreen auth={root.useRouteContext().auth} initialMode={signIn.useSearch().mode ?? "sign-in"} onAuthenticated={useSessionRecheck()} />
			),
			getParentRoute: () => root,
			path: "/sign-in",
			validateSearch: (search: Record<string, unknown>): { readonly mode?: LoginMode; readonly returnTo?: string } => ({
				...(search.mode === "sign-up" ? { mode: "sign-up" } : {}),
				...(typeof search.returnTo === "string" ? { returnTo: search.returnTo } : {}),
			}),
		});
		const resetPassword = createRoute({
			component: (): ReactElement => <ResetPassword auth={root.useRouteContext().auth} token={resetPassword.useSearch().token} />,
			getParentRoute: () => root,
			path: "/reset-password",
			validateSearch: (search: Record<string, unknown>) => ({ token: typeof search.token === "string" ? search.token : "" }),
		});
		const accountPage = createRoute({
			component: (): ReactElement => {
				const leave = useLeaveSession();
				const recheck = useSessionRecheck();
				// Marking the location as a sign-out lands the check's signed-out answer on the marketing home, as a sign-out does.
				return (
					<AccountScreen
						client={account}
						onDeleted={() => {
							leave();
							recheck();
						}}
					/>
				);
			},
			getParentRoute: () => root,
			path: "/account",
			staticData: { signedIn: true },
		});
		return [signIn, resetPassword, accountPage];
	},
}));
