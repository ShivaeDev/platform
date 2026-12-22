import { createRoute } from "@tanstack/react-router";
import type { ReactElement } from "react";
import { clientModule } from "#client/module.ts";
import { AccountPage } from "#test/notes/AccountPage.tsx";
import type { BrowserAuth } from "#test/notes/browserAuth.ts";
import { SignInPage } from "#test/notes/SignInPage.tsx";

export function accountModule(auth: BrowserAuth) {
	return clientModule({}, () => ({
		routes: (root) => [
			createRoute({
				component: (): ReactElement => <SignInPage signIn={auth.signIn} />,
				getParentRoute: () => root,
				path: "/sign-in",
				staticData: { signedOut: true },
			}),
			createRoute({
				component: (): ReactElement => <AccountPage auth={auth} />,
				getParentRoute: () => root,
				path: "/account",
				staticData: { signedIn: true },
			}),
		],
	}));
}
