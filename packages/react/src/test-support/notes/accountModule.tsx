import { createRoute } from "@tanstack/react-router";
import type { ReactElement } from "react";
import { clientModule } from "#client/module.ts";
import { useTypedEmail } from "#client/useTypedEmail.ts";
import { AccountPage } from "#test/notes/AccountPage.tsx";
import type { AppParts } from "#test/notes/appParts.ts";
import { Given } from "#test/notes/Given.tsx";
import { SignInPage } from "#test/notes/SignInPage.tsx";
import { SignUpPage } from "#test/notes/SignUpPage.tsx";
import { Written } from "#test/notes/Written.tsx";

export function accountModule({ own }: AppParts) {
	return clientModule({}, () => ({
		routes: (root) => [
			createRoute({
				component: () => <SignInPage heading="Sign in" typed={useTypedEmail()} />,
				getParentRoute: () => root,
				path: "/sign-in",
				staticData: { signedOut: true },
			}),
			createRoute({
				component: SignUpPage,
				getParentRoute: () => root,
				path: "/sign-up",
				staticData: { signedOut: true },
				validateSearch: ({ returnTo = "" }: Record<string, unknown>) => ({ returnTo: String(returnTo) }),
			}),
			createRoute({
				component: (): ReactElement => <h1>You joined</h1>,
				getParentRoute: () => root,
				path: "/join/$code",
				staticData: { invitation: true, signedIn: true },
			}),
			createRoute({
				component: (): ReactElement => (
					<AccountPage>
						<output aria-label="Signed in as">{root.useRouteContext().session()?.user.name}</output>
						<Given when={own.has("note count in the menu")}>
							<Written />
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
