import { describe, expect, it } from "vitest";
import { permission } from "@shivaedev/access/permission.ts";
import { isAdminIndex, isAdminPath, matchAdminRoute } from "#matchAdminRoute.ts";
import type { AdminRoute } from "#page.ts";

const routes: readonly AdminRoute[] = [
	{ detail: { path: "/admin/reports/$id", title: "Report" }, path: "/admin/reports", permission: permission("reports.read"), title: "Reports" },
	{
		detail: { path: "/admin/invoices/{$invoiceId}", title: "Invoice" },
		path: "/admin/invoices",
		permission: permission("invoices.read"),
		title: "Invoices",
	},
	{ path: "/admin/teams/$team/members", permission: permission("teams.read"), title: "Team members" },
	{ path: "/admin/logs/{-$day}", permission: permission("logs.read"), title: "Logs" },
];

describe("the admin route a location belongs to", () => {
	for (const [name, pathname, page] of [
		["the bare admin index", "/admin", "none"],
		["a literal under a detail path", "/admin/reports/new", "Reports"],
		["a brace detail", "/admin/invoices/42", "Invoices"],
		["a parameter in a page's path", "/admin/teams/blue/members", "Team members"],
		["a trailing slash", "/admin/reports/", "Reports"],
		["an optional segment absent from the URL", "/admin/logs", "none"],
		["an optional segment present in the URL", "/admin/logs/monday", "Logs"],
		["a nested child of a detail", "/admin/reports/7/history", "none"],
		["an unknown path", "/admin/unknown", "none"],
	] as const) {
		it(`is ${page} for ${name}`, () => {
			expect(matchAdminRoute(routes, pathname)?.title ?? "none").toBe(page);
		});
	}
});

describe("the admin area", () => {
	for (const [pathname, index, area] of [
		["/admin", true, true],
		["/admin/", true, true],
		["/admin/reports", false, true],
		["/administration", false, false],
		["/", false, false],
	] as const) {
		it(`${area ? "holds" : "does not hold"} ${pathname}${index ? ", its index" : ""}`, () => {
			expect({ area: isAdminPath(pathname), index: isAdminIndex(pathname) }).toStrictEqual({ area, index });
		});
	}
});
