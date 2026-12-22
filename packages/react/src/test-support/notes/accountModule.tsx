import { createRoute } from "@tanstack/react-router";
import type { ReactElement } from "react";
import { clientModule } from "#client/module.ts";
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
		],
	}));
}
