import type { ContractClient } from "@shivaedev/contract/makeClient.ts";
import type { JobsDeadLetter } from "#jobs/DeadLetter.ts";
import type { JobsPage } from "#jobs/Page.ts";
import type { JobsRow } from "#jobs/Row.ts";

export type AdminJob = JobsRow | JobsDeadLetter;
export type JobsViewClient = ContractClient<typeof JobsPage.contract>;
