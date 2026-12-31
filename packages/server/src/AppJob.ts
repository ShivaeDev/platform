import type { JobPayloadSchema, JobQueue, JobRegistration, JobSchedule } from "@shivaedev/jobs/server/definition.ts";

// The admin page decodes every payload, and nothing could give it a service that only one queue's schema needs.
export type AppJob = JobRegistration<unknown, JobQueue<JobPayloadSchema & { readonly DecodingServices: never }> | JobSchedule>;
