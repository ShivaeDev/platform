import type { SourceFile } from "@typescript/native/ast";
import { namedImports } from "#imports/namedImports.ts";

export interface AdminBindings {
	readonly factories: ReadonlySet<string>;
	readonly guards: ReadonlySet<string>;
	readonly permissions: ReadonlySet<string>;
}

export function adminBindings(tree: SourceFile): AdminBindings {
	const factories = new Set<string>();
	const permissions = new Set<string>();
	const guards = new Set<string>(["middleware"]);
	for (const { local, module, name } of namedImports(tree)) {
		if (module.startsWith("@shivaedev/admin/") && ["adminApp", "adminPage", "adminScreen", "serveAdminPage"].includes(name)) {
			factories.add(local);
		}
		if (/(?:^|[/#])admin\//u.test(module)) {
			permissions.add(local);
		}
		if (module.startsWith("@shivaedev/") && ["requirePermission", "permissionMiddleware", "permissionReadPolicy"].includes(name)) {
			guards.add(local);
		}
	}
	return { factories, guards, permissions };
}
