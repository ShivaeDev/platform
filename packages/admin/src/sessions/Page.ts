import { Sessions } from "@shivaedev/identity/generated/Sessions.ts";
import { SessionsPermission } from "@shivaedev/identity/sessionPermissions.ts";
import { adminPage } from "#page.ts";

export const SessionsPage = adminPage({
	contract: Sessions,
	permission: SessionsPermission,
	route: { path: "/admin/sessions", title: "Sessions" },
});
