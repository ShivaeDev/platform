export interface ReleaseCiRun {
	readonly conclusion: string | null;
	readonly createdAt: string;
	readonly headSha: string;
	readonly status: string;
}

interface ReleasePull {
	readonly headRefOid: string;
	readonly mergeQueueEntry: { readonly id: string } | null;
	readonly removedFromQueueAt?: string | undefined;
	readonly state: string;
}

function after(time: string | undefined, run: ReleaseCiRun) {
	return time !== undefined && Date.parse(time) >= Date.parse(run.createdAt);
}

// The pull_request run checks the release head alone; the merge queue checks it on top of main, so its verdict after approval is the latest one.
function leftQueue(pull: ReleasePull, run: ReleaseCiRun, queueRun: ReleaseCiRun | undefined) {
	const queueFailed = queueRun !== undefined && queueRun.status === "completed" && queueRun.conclusion !== "success";
	return (queueFailed && after(queueRun.createdAt, run)) || after(pull.removedFromQueueAt, run);
}

export function releaseHoldReason(pull: ReleasePull | undefined, run?: ReleaseCiRun, queueRun?: ReleaseCiRun): string | undefined {
	if (pull?.state !== "OPEN") {
		return undefined;
	}
	if (pull.mergeQueueEntry !== null) {
		return "merge queue";
	}
	if (run?.headSha !== pull.headRefOid || leftQueue(pull, run, queueRun)) {
		return undefined;
	}
	if (run.status === "queued" || run.status === "in_progress") {
		return `approved CI ${run.status}`;
	}
	if (run.status === "completed" && run.conclusion === "success") {
		return "CI succeeded";
	}
	return undefined;
}
