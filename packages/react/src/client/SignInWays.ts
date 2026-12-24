import { createElement, type ReactNode } from "react";
import { SignInPanel } from "#client/signIn/SignInPanel.tsx";

// The buttons of the providers that the server offers, for a sign-in page. `returnTo` is the page that a person reaches with them.
export function SignInWays({ returnTo = "/" }: { readonly returnTo?: string | undefined }): ReactNode {
	return createElement(SignInPanel, { returnTo });
}
