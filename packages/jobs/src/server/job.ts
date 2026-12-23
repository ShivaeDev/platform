export type JobState = "created" | "retry" | "active" | "completed" | "cancelled" | "failed";

export interface WorkerJob<T = unknown> {
	data: T;
	expireInSeconds: number;
	groupId?: string | null;
	groupTier?: string | null;
	heartbeatSeconds: number | null;
	id: string;
	name: string;
	retryCount: number;
	retryLimit: number;
	signal: AbortSignal;
	startedOn: Date;
}

export type JobAttempt = Pick<WorkerJob, "id" | "name" | "retryCount" | "startedOn">;

export interface Job<T = unknown> extends Omit<WorkerJob<T>, "startedOn"> {
	blocked: boolean;
	blocking: boolean;
	completedOn: Date | null;
	createdOn: Date;
	deadLetter: string;
	deleteAfterSeconds: number;
	heartbeatOn: Date | null;
	keepUntil: Date;
	output: object | null;
	pendingDependencies: number;
	policy: string;
	priority: number;
	retryBackoff: boolean;
	retryDelay: number;
	retryDelayMax?: number;
	singletonKey: string | null;
	singletonOn: Date | null;
	sourceCreatedOn: Date | null;
	sourceId: string | null;
	sourceName: string | null;
	sourceOutput: object | null;
	sourceRetryCount: number | null;
	sourceRootId: string | null;
	startAfter: Date;
	startedOn: Date | null;
	state: JobState;
}
