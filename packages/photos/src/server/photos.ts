import { defineSchedule } from "@shivaedev/jobs/server/defineSchedule.ts";
import { jobModule } from "@shivaedev/jobs/server/jobModule.ts";
import { makePgBoss } from "@shivaedev/jobs/server/service.ts";
import { removeUnusedPhotos } from "#server/removeUnusedPhotos.ts";
import { StoredPhotos } from "#server/StoredPhotos.ts";

export const RemoveUnusedPhotos = defineSchedule({ cron: "23 * * * *", name: "remove-unused-photos" });
const PhotoJobs = makePgBoss("@shivaedev/photos/PhotoJobs");
const { queues, workers } = jobModule(PhotoJobs.layer, { jobs: [RemoveUnusedPhotos.run(removeUnusedPhotos)] });

export function photos() {
	return { queues, services: StoredPhotos.layer, workers };
}
