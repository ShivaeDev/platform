import { role } from "@shivaedev/access/role.ts";
import { roleSet } from "@shivaedev/access/roleSet.ts";
import { AssignRoles, DeleteUsers } from "@shivaedev/identity/roles.ts";
import { ManageSessions } from "@shivaedev/identity/sessionPermissions.ts";
import { ReadJobs, ReadUsers, RetryJobs } from "#permissions.ts";
import { ReadTasks } from "#test/taskPermission.ts";

export const Access = roleSet(
	role("user", []),
	role("assigner", [AssignRoles]),
	role("admin", [ReadUsers, ReadJobs, RetryJobs]),
	role("owner", [ReadUsers, ReadJobs, RetryJobs, ReadTasks.any, AssignRoles, DeleteUsers, ManageSessions]),
	role("delegate", [ReadUsers, AssignRoles]),
	role("auditor", [ReadUsers]),
	role("steward", [ReadUsers, DeleteUsers]),
	role("operator", [ReadJobs, ReadTasks]),
);
