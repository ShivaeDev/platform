import { Link } from "@tanstack/react-router";
import { cn } from "cn";
import type { ReactElement, ReactNode } from "react";
import { useAdminNavigation } from "@shivaedev/admin/client/adminApp.ts";
import { useSignOut } from "@shivaedev/react/client/adapters/useSignOut.ts";
import { ActionFailure } from "#client/ActionFailure.tsx";
import { Button } from "#client/ui/button.tsx";

export function MainMenu({ links, stands }: { readonly links: readonly ReactNode[]; readonly stands: boolean }): ReactElement {
	return (
		<nav
			aria-label="Main"
			className={cn(
				"flex flex-wrap items-center gap-x-5 gap-y-1 text-sm [&_a]:py-2 [&_a]:hover:underline [&_a[aria-current]]:font-semibold",
				stands && "computer:flex-col computer:items-stretch computer:[&_a]:px-3",
			)}
		>
			<Link activeOptions={{ exact: true }} to="/">
				Home
			</Link>
			{links}
			<AdministrationLink />
			<Link to="/account">Your account</Link>
			<SignOut />
		</nav>
	);
}

function AdministrationLink() {
	if (useAdminNavigation().length === 0) {
		return null;
	}
	return <Link to="/admin">Administration</Link>;
}

function SignOut() {
	const state = useSignOut();
	return (
		<>
			<Button disabled={state.pending} onClick={state.dispatch} variant="outline">
				{state.pending ? "Signing out…" : "Sign out"}
			</Button>
			<ActionFailure action={state} message="Could not sign out. Try again." />
		</>
	);
}
