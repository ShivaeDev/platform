import { Effect, Schema } from "effect";
import { contract } from "@shivaedev/contract/contract.ts";
import { query } from "@shivaedev/contract/operation.ts";
import { FakeJobs } from "#generated/test-support/FakeJobs.ts";
import { FakeUsers } from "#generated/test-support/FakeUsers.ts";
import { adminPage } from "#page.ts";
import { JobsPermission, UsersPermission } from "#permissions.ts";

export const Jobs = adminPage({
	contract: FakeJobs,
	permission: JobsPermission,
	route: { detail: { path: "/admin/jobs/$id", title: "Job" }, path: "/admin/jobs", title: "Jobs" },
});
export const Users = adminPage({
	contract: FakeUsers,
	permission: UsersPermission,
	route: { path: "/admin/users", title: "Users" },
});

// Pages the admin area composes but never serves, so a contract of their operations is enough.
export const Profile = query("profile", { readPolicy: () => Effect.succeed(true), reads: () => [], success: Schema.String });
const reports = contract("admin.reports", { queries: [Profile] });
export const pagesBesideJobs = {
	"a page that reuses the jobs page's path": adminPage({
		contract: reports,
		permission: UsersPermission,
		route: { path: "/admin/jobs", title: "Reports" },
	}),
	"a page that serves the jobs contract again": adminPage({
		contract: FakeJobs,
		permission: JobsPermission,
		route: { path: "/admin/jobs-again", title: "Jobs again" },
	}),
	"a page whose contract shares only the jobs page's generated subscription": adminPage({
		contract: contract("admin.jobs", { queries: [Profile] }),
		permission: JobsPermission,
		route: { path: "/admin/changes", title: "Changes" },
	}),
	"a page whose path reuses the jobs detail pattern": adminPage({
		contract: reports,
		permission: UsersPermission,
		route: { path: "/admin/jobs/$job", title: "Reports" },
	}),
};
