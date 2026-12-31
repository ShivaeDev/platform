import { Schema } from "effect";
import { Jobs } from "#generated/Jobs.ts";

export const JobsPage = {
	contract: Jobs,
	path: "/admin/jobs",
	search: { queue: Schema.optional(Schema.String) },
	title: "Jobs",
} as const;
