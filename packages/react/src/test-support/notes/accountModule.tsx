import { createRoute } from "@tanstack/react-router";
import type { ReactElement } from "react";
import { clientModule } from "#client/module.ts";
import { AccountPage } from "#test/notes/AccountPage.tsx";
import type { AppParts } from "#test/notes/appParts.ts";
import type { BrowserAuth } from "#test/notes/browserAuth.ts";
import { Given } from "#test/notes/Given.tsx";
import { Notes } from "#test/notes/Notes.ts";
import { SignInPage } from "#test/notes/SignInPage.tsx";
import { Written } from "#test/notes/Written.tsx";

export function accountModule(auth: BrowserAuth, { own }: AppParts) {
	return clientModule({ notes: Notes }, ({ notes }) => ({
		routes: (root) => [
			...["/sign-in", "/join"].map((path) =>
				createRoute({
					component: (): ReactElement => <SignInPage signIn={auth.signIn} />,
					getParentRoute: () => root,
					path,
					staticData: { signedOut: true },
				}),
			),
			createRoute({
				component: (): ReactElement => (
					<AccountPage auth={auth}>
						<Given when={own.has("note count in the menu")}>
							<Written notes={notes} />
						</Given>
					</AccountPage>
				),
				getParentRoute: () => root,
				path: "/account",
				staticData: { signedIn: true },
			}),
		],
	}));
}
