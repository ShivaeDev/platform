import { Effect, Schema } from "effect";
import { describe, expect, it } from "vitest";
import { contract } from "@shivaedev/contract/contract.ts";
import { query } from "@shivaedev/contract/operation.ts";
import { adminPagesProblem } from "#adminPagesProblem.ts";
import { adminPage } from "#page.ts";
import { UsersPermission } from "#permissions.ts";

const list = query("list", { readPolicy: () => Effect.succeed(true), reads: () => [], success: Schema.String });
const failed = query("failed", { readPolicy: () => Effect.succeed(true), reads: () => [], success: Schema.String });

describe("the problem with an app's admin pages", () => {
	for (const [name, paths, problem] of [
		["pages with separate paths", [["/admin/jobs/", "/admin/jobs/$id/edit"], ["/admin/jobs/export"], ["/admin/jobs-archive"]], undefined],
		["the same path twice", [["/admin/jobs"], ["/admin/jobs/"]], "Duplicate admin path: /admin/jobs"],
		["the same detail pattern twice", [["/admin/jobs", "/admin/jobs/$id"], ["/admin/jobs/$job"]], "Duplicate admin path: /admin/jobs/$"],
		[
			"a page under another page's detail pattern",
			[["/admin/jobs", "/admin/jobs/$id"], ["/admin/jobs/export"]],
			"Overlapping admin paths: /admin/jobs/$ and /admin/jobs/export",
		],
		[
			"a detail pattern over another page",
			[["/admin/jobs/export"], ["/admin/jobs", "/admin/jobs/$id"]],
			"Overlapping admin paths: /admin/jobs/export and /admin/jobs/$",
		],
		["a page at the index", [["/admin"]], "Admin page path /admin must be under /admin/"],
		["a page outside the area", [["/administration"]], "Admin page path /administration must be under /admin/"],
		[
			"a detail outside its page",
			[["/admin/jobs", "/admin/jobs-archive/$id"]],
			"Admin detail path /admin/jobs-archive/$id must be under page path /admin/jobs",
		],
	] as const) {
		it(`is ${problem ?? "none"} for ${name}`, () => {
			const pages = paths.map(([path, detail], index) =>
				adminPage({
					contract: contract(`admin.page${index}`, { queries: [list] }),
					permission: UsersPermission,
					route: { path, title: "Page", ...(detail === undefined ? {} : { detail: { path: detail, title: "Detail" } }) },
				}),
			);

			expect(adminPagesProblem(pages)).toBe(problem);
		});
	}

	it("is the shared live subscription when a copied module keeps its name with other queries", () => {
		const jobs = adminPage({
			contract: contract("admin.jobs", { queries: [failed] }),
			permission: UsersPermission,
			route: { path: "/admin/jobs", title: "Jobs" },
		});
		const copied = adminPage({
			contract: contract("admin.jobs", { queries: [list] }),
			permission: UsersPermission,
			route: { path: "/admin/reports", title: "Reports" },
		});

		expect(adminPagesProblem([jobs, copied])).toBe("Duplicate admin RPC tag: admin.jobs.$changes");
	});
});
