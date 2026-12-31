import { Option } from "effect";
import { expect, it } from "vitest";
import { adminContracts } from "@shivaedev/admin/adminContracts.ts";
import { adminRoutes } from "@shivaedev/admin/adminRoutes.ts";
import { ErrorsPage } from "@shivaedev/admin/errors/Page.ts";
import { JobsPage } from "@shivaedev/admin/jobs/Page.ts";
import { OverviewPage } from "@shivaedev/admin/overview/Page.ts";
import { permissionOf } from "@shivaedev/admin/page.ts";
import * as adminPermissions from "@shivaedev/admin/permissions.ts";
import { SessionsPage } from "@shivaedev/admin/sessions/Page.ts";
import { UsersPage } from "@shivaedev/admin/users/Page.ts";
import { ManageSessions } from "@shivaedev/identity/roles.ts";
import { READY_MODULES } from "#moduleFaults.ts";
import { READY } from "#pages/adminArea.ts";

function permissionBehind({ contract }: { readonly contract: Parameters<typeof permissionOf>[0] }) {
	return Option.getOrThrow(permissionOf(contract));
}

it("knows every ready admin page by its name and address", () => {
	const { AdminPage: _, ...ready } = adminRoutes;
	expect(Object.entries(READY).map(([name, { path }]) => [name, path])).toStrictEqual(Object.entries(ready).map(([name, { path }]) => [name, path]));
});

it("knows the permission that opens every ready admin page", () => {
	const permissions: Readonly<Record<string, unknown>> = { ...adminPermissions, ManageSessions };
	expect(Object.fromEntries(Object.entries(READY).map(([name, { who }]) => [name, permissions[who]]))).toStrictEqual({
		AdminErrorsPage: permissionBehind(ErrorsPage),
		AdminJobsPage: permissionBehind(JobsPage),
		AdminOverviewPage: permissionBehind(OverviewPage),
		AdminPersonPage: permissionBehind(UsersPage),
		AdminSessionsPage: permissionBehind(SessionsPage),
		AdminUsersPage: permissionBehind(UsersPage),
	});
});

it("knows the module behind every ready admin page", () => {
	expect(READY_MODULES).toStrictEqual(Object.values(adminContracts).map(({ declaration }) => declaration.name));
});
