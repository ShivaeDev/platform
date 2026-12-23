import { Layer } from "effect";
import { Jobs } from "@shivaedev/admin/Jobs.ts";
import type { JobsEntry } from "@shivaedev/admin/jobs/entry.ts";
import { JobsPage } from "@shivaedev/admin/jobs/Page.ts";
import { pgBossQueues } from "@shivaedev/admin/server/adapters/pgBossQueues.ts";
import { serveAdminPage } from "@shivaedev/admin/server/serveAdminPage.ts";
import { SessionsPage } from "@shivaedev/admin/sessions/Page.ts";
import { Users } from "@shivaedev/admin/Users.ts";
import { UsersPage } from "@shivaedev/admin/users/Page.ts";
import { Sessions } from "@shivaedev/identity/Sessions.ts";
import { makePgBoss } from "@shivaedev/jobs/server/service.ts";

const AdminJobs = makePgBoss("app/AdminJobs");

export function foundationRegistration<const TQueues extends readonly JobsEntry[]>(...queues: TQueues) {
	return {
		admin: [serveAdminPage(JobsPage, Jobs), serveAdminPage(UsersPage, Users), serveAdminPage(SessionsPage, Sessions)] as const,
		services: pgBossQueues(AdminJobs, ...queues).pipe(Layer.provideMerge(AdminJobs.layer({ jobs: [] }))),
	};
}
