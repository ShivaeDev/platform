import type { AtomRegistry } from "effect/reactivity/AtomRegistry";
import { Route } from "effect/ui";
import { connect } from "@shivaedev/client/ui/connect.ts";
import { page } from "@shivaedev/client/ui/page.ts";
import { sessionApp } from "@shivaedev/client/ui/sessionApp.ts";
import type { VisitorAuth } from "@shivaedev/client/ui/visitor.ts";
import type { ClientOptions } from "@shivaedev/contract/ClientOptions.ts";
import { adminContracts } from "#adminContracts.ts";
import { adminRoutes } from "#adminRoutes.ts";
import { withAdmin } from "#client/ui/withAdmin.ts";
import { MissingPage, SignInPage } from "#test/ui/otherPages.ts";

const SiteRoute = Route.union({ ...adminRoutes, HomePage: Route.make("/"), MissingPage: Route.make("/*"), SignInPage: Route.make("/sign-in") });
const HomePage = page("/", { title: "Home without admin", view: (h, { title }) => h.main(h.h1(title)), who: "anybody" });

// An app whose admin area has the ready pages and none of its own.
export function readySite(
	auth: VisitorAuth,
	options: ClientOptions,
	onConnect: (registry: AtomRegistry) => void,
	roleNames: Readonly<Record<string, string>>,
) {
	const { api, client } = connect(adminContracts, options);
	const pages = withAdmin(api, { HomePage, MissingPage, SignInPage }, { roleNames });
	return { app: sessionApp(SiteRoute, { auth, client, onConnect, pages }), client };
}
