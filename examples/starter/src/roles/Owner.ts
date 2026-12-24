import { role } from "@shivaedev/access/role.ts";
import { ReadErrors, ReadJobs, ReadUsage, ReadUsers, RetryJobs } from "@shivaedev/admin/permissions.ts";
import { AssignRoles, DeleteUsers, ManageSessions } from "@shivaedev/identity/roles.ts";
import { ReadStatistics } from "#ReadStatistics.ts";

export const Owner = role("owner", [ReadUsage, ReadUsers, ReadErrors, ReadJobs, RetryJobs, ReadStatistics, AssignRoles, DeleteUsers, ManageSessions]);
