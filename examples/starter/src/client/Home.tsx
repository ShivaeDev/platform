import { Link, useLocation, useRouter } from "@tanstack/react-router";
import type { ReactElement, ReactNode } from "react";
import { signInSearch } from "@shivaedev/react/signInSearch.ts";

// The page at / for signed-in people until a module has one. Visitors see it only in an app without its marketing page.
export function Home(): ReactElement {
	const location = useLocation();
	const session = useRouter().options.context.session();
	if (!session) {
		return (
			<Page title="Your app">
				<Link search={signInSearch(location)} to="/sign-in">
					Sign in
				</Link>
			</Page>
		);
	}
	return <Page title={`Hello ${session.user.name}`}>[Placeholder] What people see first when they open your app.</Page>;
}

function Page({ children, title }: { readonly children: ReactNode; readonly title: string }) {
	return (
		<main className="mx-auto max-w-2xl space-y-4 px-4 py-12">
			<h1 className="text-3xl font-semibold">{title}</h1>
			<div>{children}</div>
		</main>
	);
}
