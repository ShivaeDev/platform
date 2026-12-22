import { useRouter } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { useSignOut } from "#client/adapters/useSignOut.ts";
import type { BrowserAuth } from "#test/notes/browserAuth.ts";

function SignOut({ action }: { readonly action: BrowserAuth["signOut"] }) {
	const signOut = useSignOut(action);
	return (
		<button onClick={() => signOut.dispatch()} type="button">
			Sign out
		</button>
	);
}

function Menu({ signOut }: { readonly signOut: BrowserAuth["signOut"] }) {
	const signedIn = useRouter().options.context.session() !== null;
	if (!signedIn) {
		return null;
	}
	return (
		<nav aria-label="Account">
			<SignOut action={signOut} />
		</nav>
	);
}

export function Shell({ children, signOut }: { readonly children: ReactNode; readonly signOut: BrowserAuth["signOut"] }) {
	return (
		<>
			<Menu signOut={signOut} />
			{children}
		</>
	);
}
