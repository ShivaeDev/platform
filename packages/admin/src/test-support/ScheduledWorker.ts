import { defineSchedule } from "@shivaedev/jobs/server/defineSchedule.ts";

export const ScheduledWorker = defineSchedule({ cron: "0 0 1 1 *", name: "scheduled", queue: { retryLimit: 0 } });
