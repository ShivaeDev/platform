import type { JobsDeadLetter } from "#jobs/DeadLetter.ts";
import type { JobsRow } from "#jobs/Row.ts";

export type AdminJob = JobsRow | JobsDeadLetter;
