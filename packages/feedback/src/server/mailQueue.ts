import { Schema } from "effect";
import { defineQueue } from "@shivaedev/jobs/server/definition.ts";
import { makePgBoss } from "@shivaedev/jobs/server/service.ts";

export const MailFeedback = defineQueue({ name: "mail-feedback", schema: Schema.Struct({ id: Schema.String }) });
export const FeedbackJobs = makePgBoss("@shivaedev/feedback/FeedbackJobs");
