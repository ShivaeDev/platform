import { Link } from "@tanstack/react-router";
import type { ReactElement, ReactNode } from "react";
import { ThemeToggle } from "#client/ThemeToggle.tsx";

// Marketing pages render outside the app's shell and may be served as static HTML, so their layout reads no session and no server data.
export function MarketingLayout({ children }: { readonly children: ReactNode }): ReactElement {
	return (
		<div className="mx-auto max-w-3xl space-y-8 px-4 py-12">
			<header className="flex flex-wrap items-center justify-between gap-4">
				<nav aria-label="Site" className="flex gap-4 [&_a]:underline">
					<Link to="/">Home</Link>
					<Link to="/about">About</Link>
				</nav>
				<div className="flex flex-wrap items-center gap-4 [&_a]:underline">
					<Link to="/sign-in">Sign in</Link>
					<Link search={{ mode: "sign-up" }} to="/sign-in">
						Create account
					</Link>
					<ThemeToggle />
				</div>
			</header>
			<main className="space-y-4">{children}</main>
		</div>
	);
}
