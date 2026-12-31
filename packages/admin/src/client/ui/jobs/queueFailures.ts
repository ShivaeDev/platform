import type { ContractClient } from "@shivaedev/contract/makeClient.ts";
import type { JobsPage } from "#jobs/Page.ts";

export type JobsClient = ContractClient<typeof JobsPage.contract>;

export const HEALTH_REJECTIONS = { JobsUnavailable: () => "The jobs cannot be read right now. Try again." };
export const QUEUE_REJECTIONS = {
	...HEALTH_REJECTIONS,
	JobsPayloadInvalid: () => "A job in this queue has a record that the app cannot read.",
	JobsQueueUnregistered: () => "The app no longer has this queue.",
};

function refused(words: string) {
	return { JobsQueueUnregistered: () => words, JobsUnavailable: () => words };
}

const RETRY = "Could not retry this job. Refresh and try again.";
export const RETRY_REJECTIONS = { ...refused(RETRY), JobsNotFailed: () => RETRY, JobsPayloadInvalid: () => RETRY };
export const RUN_REJECTIONS = refused("Could not run this schedule.");
