import type { ApiClientError } from "@shivaedev/http/apiClient.ts";
import { storeProblem } from "#server/release/askStore.ts";

// Google also answers so after a rejection. What to send then is a person's decision, so the command never sets that parameter.
export function playProblem(error: ApiClientError): string {
	return error.bodyExcerpt?.includes("changesNotSentForReview") === true
		? `Send or discard everything under Play Console > Publishing overview first; Google Play does not send the app's changes for review by itself now. ${storeProblem(error)}`
		: storeProblem(error);
}
