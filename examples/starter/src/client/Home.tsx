import { Link, useLocation } from "@tanstack/react-router";
import type { ReactElement } from "react";
import { signInSearch } from "@shivaedev/react/signInSearch.ts";

export function Home(): ReactElement {
	const location = useLocation();
	return (
		<main className="mx-auto max-w-2xl space-y-4 px-4 py-12">
			<h1 className="text-3xl font-semibold">Your app</h1>
			<Link search={signInSearch(location)} to="/sign-in">
				Sign in
			</Link>
		</main>
	);
}
