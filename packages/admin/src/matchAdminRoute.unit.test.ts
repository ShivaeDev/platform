import { describe, expect, it } from "vitest";
import { permission } from "@shivaedev/access/permission.ts";
import { matchAdminPage } from "@shivaedev/react/client/matchAdminPage.ts";
import { matchAdminRoute } from "#matchAdminRoute.ts";
import type { AdminRoute } from "#page.ts";

const routes: readonly AdminRoute[] = [
	{ path: "/admin/reports", permission: permission("reports.read"), title: "Reports" },
	{ path: "/admin/invoices/{$invoiceId}", permission: permission("invoices.read"), title: "Invoices" },
	{ path: "/admin/teams/$team/members", permission: permission("teams.read"), title: "Team members" },
	{ path: "/admin/logs/{-$day}", permission: permission("logs.read"), title: "Logs" },
];

const cases = [
	["the bare admin index", "/admin", "Reports"],
	["a path beneath a page", "/admin/reports/new", "none"],
	["a brace parameter in a page's path", "/admin/invoices/42", "Invoices"],
	["a parameter in a page's path", "/admin/teams/blue/members", "Team members"],
	["a trailing slash", "/admin/reports/", "Reports"],
	["an optional segment absent from the URL", "/admin/logs", "none"],
	["an optional segment present in the URL", "/admin/logs/monday", "Logs"],
	["an unknown path", "/admin/unknown", "none"],
] as const;

describe("admin's matcher and react's root guard", () => {
	for (const [name, pathname, page] of cases) {
		it(`pick the same page for ${name}`, () => {
			const pages = routes.map((route) => ({ route }));

			expect({
				admin: matchAdminRoute(routes, pathname)?.title ?? "none",
				react: matchAdminPage(pages, pathname)?.route.title ?? "none",
			}).toStrictEqual({ admin: page, react: page });
		});
	}
});
