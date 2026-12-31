import { Schema } from "effect";
import { defineQueue } from "@shivaedev/jobs/server/definition.ts";

export const MailFeedback = defineQueue({ name: "mail-feedback", schema: Schema.Struct({ id: Schema.String }) });
