import { createFileRoute, createRootRoute, createRoute } from "@tanstack/react-router";
import { sessionRoot } from "#client/sessionRoot.ts";
import type { SessionRouting } from "#client/sessionRouter.ts";
import { ReadReports } from "#test/session-app/modules.tsx";
import { NotFound } from "#test/session-app/screens.tsx";

// routes/__root.tsx and the route files, then the tree TanStack's router plugin would generate from them, written by hand because the
// plugin is not a dependency here; the plugin sets each route's parent with update(... as any), which assigns the same options.
const rootRoute = sessionRoot({ notFound: NotFound });
const IndexRoute = createFileRoute("/")({ component: () => <h1>Welcome to the file routes</h1>, staticData: { marketing: true } });
const JournalRoute = createFileRoute("/journal")({ component: () => <h1>Journal</h1>, staticData: { signedIn: true } });
const LedgerRoute = createFileRoute("/ledger")({ component: () => <h1>Ledger</h1>, staticData: { permission: ReadReports } });
Object.assign(IndexRoute.options, { getParentRoute: () => rootRoute, id: "/", path: "/" });
Object.assign(JournalRoute.options, { getParentRoute: () => rootRoute, id: "/journal", path: "/journal" });
Object.assign(LedgerRoute.options, { getParentRoute: () => rootRoute, id: "/ledger", path: "/ledger" });

declare module "@tanstack/react-router" {
	interface FileRoutesByPath {
		"/": { fullPath: "/"; id: "/"; parentRoute: typeof rootRoute; path: "/"; preLoaderRoute: typeof IndexRoute };
		"/journal": { fullPath: "/journal"; id: "/journal"; parentRoute: typeof rootRoute; path: "/journal"; preLoaderRoute: typeof JournalRoute };
		"/ledger": { fullPath: "/ledger"; id: "/ledger"; parentRoute: typeof rootRoute; path: "/ledger"; preLoaderRoute: typeof LedgerRoute };
	}
}

const foreignRoot = createRootRoute();
const sharedRoot = sessionRoot();

export const fileRoutings = {
	"a file tree that also serves the notes module's /notes": {
		routeTree: sharedRoot._addFileChildren({
			Notes: createRoute({ component: () => <h1>Notes</h1>, getParentRoute: () => sharedRoot, path: "/notes" }),
		}),
		stops: true,
	},
	"a file tree whose root sessionRoot did not make": {
		routeTree: foreignRoot._addFileChildren({ Index: createRoute({ getParentRoute: () => foreignRoot, path: "/" }) }),
		stops: true,
	},
	"its file routes": { routeTree: rootRoute._addFileChildren({ IndexRoute, JournalRoute, LedgerRoute }) },
} satisfies Record<string, SessionRouting & { readonly stops?: true }>;
