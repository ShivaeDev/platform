import { role } from "@shivaedev/access/role.ts";
import { ReadErrors, ReadJobs, ReadUsage, ReadUsers } from "@shivaedev/admin/permissions.ts";
import { ManageSessions } from "@shivaedev/identity/roles.ts";
import { ReadStatistics } from "#ReadStatistics.ts";

export const Admin = role("admin", [ReadUsage, ReadUsers, ReadErrors, ReadJobs, ReadStatistics, ManageSessions]);
