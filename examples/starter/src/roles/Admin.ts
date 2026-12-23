// trial
import { role } from "@shivaedev/access/role.ts";
import { ReadJobs, ReadUsers } from "@shivaedev/admin/permissions.ts";
import { ManageSessions } from "@shivaedev/identity/roles.ts";
import { ReadStatistics } from "#ReadStatistics.ts";

export const Admin = role("admin", [ReadUsers, ReadJobs, ReadStatistics, ManageSessions]);
