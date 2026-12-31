import { adminPermission } from "@shivaedev/access/permission.ts";

export const ReadErrors = adminPermission("errors.read");
export const ReadUsage = adminPermission("usage.read");
export const ReadUsers = adminPermission("users.read");
export const ReadJobs = adminPermission("jobs.read");
export const RetryJobs = adminPermission("jobs.retry");
