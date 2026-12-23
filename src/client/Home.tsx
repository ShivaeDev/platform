import { Link, rootRouteId, useLocation, useRouteContext } from "@tanstack/react-router";
import type { ReactElement } from "react";
import { useSignOut } from "@shivaedev/react/client/adapters/useSignOut.ts";
import { signInSearch } from "@shivaedev/react/signInSearch.ts";
import { ActionFailure } from "#client/ActionFailure.tsx";
import { Button } from "#client/ui/button.tsx";

export function Home(): ReactElement {
	const { auth } = useRouteContext({ from: rootRouteId });
	const signOut = useSignOut(auth.signOut);
	const location = useLocation();
	return (
		<main className="mx-auto max-w-2xl space-y-4 px-4 py-12">
			<h1 className="text-3xl font-semibold">Your app</h1>
			<Link search={signInSearch(location)} to="/sign-in">
				Sign in
			</Link>
			<Button disabled={signOut.pending} onClick={() => signOut.dispatch()} variant="outline">
				Sign out
			</Button>
			<ActionFailure action={signOut} message="Could not sign out. Try again." />
		</main>
	);
}
