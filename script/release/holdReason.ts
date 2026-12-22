export interface ReleaseCiRun {
	readonly conclusion: string | null;
	readonly createdAt: string;
	readonly status: string;
}

interface ReleasePull {
	readonly mergeQueueEntry: { readonly id: string } | null;
	readonly removedFromQueueAt?: string | undefined;
}

export function releaseHoldReason(pull: ReleasePull, run: ReleaseCiRun | undefined): string | undefined {
	if (pull.mergeQueueEntry !== null) {
		return "merge queue";
	}
	if (run === undefined) {
		return undefined;
	}
	// GitHub removes a release from the queue when its merge group fails, and that verdict on top of current main overrules the older run on the head alone.
	if (pull.removedFromQueueAt !== undefined && Date.parse(pull.removedFromQueueAt) >= Date.parse(run.createdAt)) {
		return undefined;
	}
	if (run.status === "queued" || run.status === "in_progress") {
		return `approved CI ${run.status}`;
	}
	return run.status === "completed" && run.conclusion === "success" ? "CI succeeded" : undefined;
}
