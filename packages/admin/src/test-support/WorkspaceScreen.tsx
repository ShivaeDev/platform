import { Predicate } from "effect";
import type { Permission } from "@shivaedev/access/permission.ts";
import { permissionGuard } from "@shivaedev/react/adapters/permissionGuard.ts";
import { signInRedirect } from "@shivaedev/react/signInRedirect.ts";
import { adminPermissionGuard } from "#client/adminPermissionGuard.ts";
import { WorkspacePages } from "#test/workspaces.ts";

// The guard answers a refused page with TanStack's not-found result, which a router renders as its not-found page.
function refusedAs(path: string, permissions: readonly Permission[]): "not found" | undefined {
	try {
		adminPermissionGuard(
			WorkspacePages.pages,
			permissionGuard({ session: () => ({ user: { permissions } }), signedOut: signInRedirect("/sign-in") }),
		)({
			location: { href: path, pathname: path },
			matches: [],
		});
		return undefined;
	} catch (answer) {
		if (Predicate.hasProperty(answer, "isNotFound") && answer.isNotFound === true) {
			return "not found";
		}
		throw answer;
	}
}

export function WorkspaceScreen({ path, permissions }: { readonly path: string; readonly permissions: readonly Permission[] }) {
	return refusedAs(path, permissions) === "not found" ? <p>Page not found</p> : <main>Workspaces: {path}</main>;
}
