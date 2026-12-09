import { Link } from "@tanstack/react-router";
import type { ReactElement } from "react";
import type { SessionRouting } from "@shivaedev/react/client/sessionRouter.ts";
import { AdminShell } from "#client/AdminShell.tsx";
import { Home } from "#client/Home.tsx";
import { Notices } from "#client/Notices.tsx";
import { Shell } from "#client/Shell.tsx";
import { parseSearch, stringifySearch } from "#client/search.ts";

function NotFound(): ReactElement {
	return (
		<main className="space-y-4 p-8">
			<h1 className="text-3xl font-semibold">Page not found</h1>
			<p>There is no page at this address.</p>
			<Link className="underline" to="/">
				Back to home
			</Link>
		</main>
	);
}

export const routing = {
	adminShell: AdminShell,
	home: Home,
	notFound: NotFound,
	notices: Notices,
	parseSearch,
	shell: Shell,
	stringifySearch,
} satisfies SessionRouting;
