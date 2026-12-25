import { defineSchedule } from "@shivaedev/jobs/server/defineSchedule.ts";
import { makePgBoss } from "@shivaedev/jobs/server/service.ts";
import { eraseDeletedRows } from "@shivaedev/sql/eraseDeletedRows.ts";

export const EraseDeletedRows = defineSchedule({ cron: "0 0 * * *", name: "erase-deleted-rows" });

export const deletedRows = makePgBoss("@shivaedev/server/DeletedRowsJobs").layer({ jobs: [EraseDeletedRows.run(eraseDeletedRows())] });
