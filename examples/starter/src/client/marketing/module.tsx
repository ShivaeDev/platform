import { createRoute } from "@tanstack/react-router";
import type { ReactElement } from "react";
import { clientModule } from "@shivaedev/react/client/module.ts";
import { MarketingLayout } from "#client/marketing/Layout.tsx";

// Placeholder copy: replace it with the app's own before launch.
function MarketingHome(): ReactElement {
	return (
		<MarketingLayout>
			<h1 className="text-3xl font-semibold">[Placeholder] Your app</h1>
			<p>[Placeholder] One sentence on what your app does for the people it serves.</p>
		</MarketingLayout>
	);
}

function About(): ReactElement {
	return (
		<MarketingLayout>
			<h1 className="text-3xl font-semibold">About</h1>
			<p>[Placeholder] Who makes this app and why.</p>
		</MarketingLayout>
	);
}

// A marketing route is public whether or not a session exists and renders outside the app's shell; at / it is the signed-out home. Its head is what a search and a shared link show.
export const marketingModule = clientModule({}, () => ({
	routes: (root) => [
		createRoute({
			component: MarketingHome,
			getParentRoute: () => root,
			head: () => ({ meta: [{ content: "[Placeholder] One sentence on what your app does for the people it serves.", name: "description" }] }),
			path: "/",
			staticData: { marketing: true },
		}),
		createRoute({
			component: About,
			getParentRoute: () => root,
			head: () => ({ meta: [{ title: "About" }, { content: "[Placeholder] Who makes this app and why.", name: "description" }] }),
			path: "/about",
			staticData: { marketing: true },
		}),
	],
}));
