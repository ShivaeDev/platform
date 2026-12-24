import { role } from "@shivaedev/access/role.ts";
import { roleSet } from "@shivaedev/access/roleSet.ts";
import { AssignRoles, DeleteUsers, ManageSessions } from "@shivaedev/identity/roles.ts";
import { ReadErrors, ReadJobs, ReadUsage, ReadUsers, RetryJobs } from "#permissions.ts";
import { ReadTasks } from "#test/ReadTasks.ts";

export const Access = roleSet(
	role("user", []),
	role("assigner", [AssignRoles]),
	role("admin", [ReadUsers, ReadJobs, RetryJobs]),
	role("owner", [ReadErrors, ReadUsage, ReadUsers, ReadJobs, RetryJobs, ReadTasks.any, AssignRoles, DeleteUsers, ManageSessions]),
	role("delegate", [ReadUsers, AssignRoles]),
	role("auditor", [ReadUsers]),
	role("steward", [ReadUsers, DeleteUsers]),
	role("operator", [ReadJobs, ReadTasks]),
);
