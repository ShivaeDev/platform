import type { AtomRegistry } from "effect/reactivity/AtomRegistry";
import { Route } from "effect/ui";
import { connect } from "@shivaedev/client/ui/connect.ts";
import { anybody, signedOut } from "@shivaedev/client/ui/pages.ts";
import { sessionApp } from "@shivaedev/client/ui/sessionApp.ts";
import type { VisitorAuth } from "@shivaedev/client/ui/visitor.ts";
import type { ClientOptions } from "@shivaedev/contract/ClientOptions.ts";
import { adminArea } from "#client/ui/adminArea.ts";
import { adminPages } from "#client/ui/adminPages.ts";

const area = adminArea({});
const SiteRoute = Route.union({ ...area.routes, Home: Route.make("/"), Missing: Route.make("/*"), SignIn: Route.make("/sign-in") });

// An app whose admin area has the ready pages and none of its own.
export function readySite(
	auth: VisitorAuth,
	options: ClientOptions,
	onConnect: (registry: AtomRegistry) => void,
	roleNames: Readonly<Record<string, string>>,
) {
	const { api, client } = connect(area.contracts, options);
	const app = sessionApp(SiteRoute, {
		auth,
		client,
		onConnect,
		pages: {
			...adminPages(area, { api, roleNames, screens: {} }),
			Home: anybody((h) => h.h1("Home without admin")),
			Missing: anybody((h) => h.h1("Page not found")),
			SignIn: signedOut((h) => h.h1("Sign in")),
		},
	});
	return { app, client };
}
