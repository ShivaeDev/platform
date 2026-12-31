import { defineSchedule } from "@shivaedev/jobs/server/defineSchedule.ts";
import { removeUnusedPhotos } from "#server/removeUnusedPhotos.ts";
import { StoredPhotos } from "#server/StoredPhotos.ts";

export const RemoveUnusedPhotos = defineSchedule({ cron: "23 * * * *", name: "remove-unused-photos" });

export function photos() {
	return { jobs: [RemoveUnusedPhotos.run(removeUnusedPhotos)], services: StoredPhotos.layer };
}
