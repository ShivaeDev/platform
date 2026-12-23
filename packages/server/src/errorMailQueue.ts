import { Effect, Schema } from "effect";
import { defineQueue } from "@shivaedev/jobs/server/definition.ts";
import { makePgBoss } from "@shivaedev/jobs/server/service.ts";

const DELAY_SECONDS = 300;

export const MailNewErrors = defineQueue({ key: [], name: "mail-new-errors", queue: { policy: "stately" }, schema: Schema.Struct({}) });
export const ErrorJobs = makePgBoss("@shivaedev/server/ErrorJobs");
export const errorMailQueue = ErrorJobs.layer({ jobs: [MailNewErrors] });
export const queueErrorMail = Effect.flatMap(ErrorJobs, (jobs) => jobs.enqueue(MailNewErrors, {}, { startAfter: DELAY_SECONDS }));
