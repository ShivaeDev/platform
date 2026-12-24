import { Link, useLocation } from "@tanstack/react-router";
import type { ReactElement } from "react";
import { signInSearch } from "@shivaedev/react/signInSearch.ts";
import { useSignedIn } from "#client/useSignedIn.ts";

export function Home(): ReactElement {
	return (
		<main className="mx-auto max-w-2xl space-y-4 px-4 py-12 sm:px-6">
			<h1 className="text-3xl font-semibold">Your app</h1>
			<SignInLink />
		</main>
	);
}

function SignInLink() {
	const location = useLocation();
	if (useSignedIn()) {
		return null;
	}
	return (
		<Link className="underline" search={signInSearch(location)} to="/sign-in">
			Sign in
		</Link>
	);
}
