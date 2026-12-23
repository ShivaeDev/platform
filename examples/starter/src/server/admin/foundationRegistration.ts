import { Layer } from "effect";
import { Jobs } from "@shivaedev/admin/Jobs.ts";
import type { JobsEntry } from "@shivaedev/admin/jobs/entry.ts";
import { pgBossQueues } from "@shivaedev/admin/server/adapters/pgBossQueues.ts";
import { Users } from "@shivaedev/admin/Users.ts";
import { Sessions } from "@shivaedev/identity/Sessions.ts";
import { makePgBoss } from "@shivaedev/jobs/server/service.ts";

const AdminJobs = makePgBoss("app/AdminJobs");

export function foundationRegistration<const TQueues extends readonly JobsEntry[]>(...queues: TQueues) {
	return {
		admin: [Jobs, Users, Sessions] as const,
		services: pgBossQueues(AdminJobs, ...queues).pipe(Layer.provideMerge(AdminJobs.layer({ jobs: [] }))),
	};
}
