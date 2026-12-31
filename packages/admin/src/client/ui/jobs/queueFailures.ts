import type { ContractClient } from "@shivaedev/contract/makeClient.ts";
import type { JobsPage } from "#jobs/Page.ts";

export type JobsClient = ContractClient<typeof JobsPage.contract>;

export const HEALTH_FAILURES = { JobsUnavailable: () => ({ message: "The jobs cannot be read right now. Try again." }) };
export const QUEUE_FAILURES = {
	...HEALTH_FAILURES,
	JobsPayloadInvalid: () => ({ message: "A job in this queue has a record that the app cannot read." }),
	JobsQueueUnregistered: () => ({ message: "The app no longer has this queue." }),
};

function refused(message: string) {
	return { JobsQueueUnregistered: () => ({ message }), JobsUnavailable: () => ({ message }) };
}

const RETRY = "Could not retry this job. Refresh and try again.";
export const RETRY_FAILURES = { ...refused(RETRY), JobsNotFailed: () => ({ message: RETRY }), JobsPayloadInvalid: () => ({ message: RETRY }) };
export const RUN_FAILURES = refused("Could not run this schedule.");
