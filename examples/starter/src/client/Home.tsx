import { Link, useLocation, useRouter } from "@tanstack/react-router";
import type { ReactElement } from "react";
import { signInSearch } from "@shivaedev/client/signInSearch.ts";

// The page at / for signed-in people until a module has one. Visitors see it only in an app without its marketing page.
export function Home(): ReactElement {
	const location = useLocation();
	const session = useRouter().options.context.session();
	if (session) {
		return (
			<main className="mx-auto max-w-2xl space-y-4 px-4 py-12">
				<h1 className="text-3xl font-semibold">Hello {session.user.name}</h1>
				<p>[Placeholder] What people see first when they open your app.</p>
			</main>
		);
	}
	return (
		<main className="mx-auto max-w-2xl space-y-4 px-4 py-12">
			<h1 className="text-3xl font-semibold">Your app</h1>
			<Link search={signInSearch(location)} to="/sign-in">
				Sign in
			</Link>
		</main>
	);
}
