import type { JobPayloadSchema, QueueWorker, ScheduledWorker } from "@shivaedev/jobs/server/definition.ts";

// The admin page decodes every payload, and nothing could give it a service that only one queue's schema needs.
export type AppJob = QueueWorker<JobPayloadSchema & { readonly DecodingServices: never }> | ScheduledWorker;
