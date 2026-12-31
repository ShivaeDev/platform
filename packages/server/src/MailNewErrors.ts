import { Schema } from "effect";
import { defineQueue } from "@shivaedev/jobs/server/definition.ts";

const DELAY_SECONDS = 300;

export const MailNewErrors = defineQueue({ key: [], name: "mail-new-errors", queue: { policy: "stately" }, schema: Schema.Struct({}) });
export const queueErrorMail = MailNewErrors.enqueue({}, { startAfter: DELAY_SECONDS });
