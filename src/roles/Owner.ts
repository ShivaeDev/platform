import { role } from "@shivaedev/access/role.ts";
import { ReadJobs, ReadUsers, RetryJobs } from "@shivaedev/admin/permissions.ts";
import { AssignRoles, DeleteUsers } from "@shivaedev/identity/roles.ts";
import { ManageSessions } from "@shivaedev/identity/sessionPermissions.ts";
import { ReadStatistics } from "#ReadStatistics.ts";

export const Owner = role("owner", [ReadUsers, ReadJobs, RetryJobs, ReadStatistics, AssignRoles, DeleteUsers, ManageSessions]);
