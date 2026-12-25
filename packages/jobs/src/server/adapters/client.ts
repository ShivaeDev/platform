import type { ClientDatabase } from "#server/ClientDatabase.ts";
import type { ClientOptions, StopOptions } from "#server/clientOptions.ts";
import type { EngineSchedule } from "#server/engineClient.ts";
import type { EnqueueOptions, ScheduleOptions } from "#server/enqueueOptions.ts";
import type { Job, WorkerJob } from "#server/job.ts";
import type { QueueOptions } from "#server/queueOptions.ts";
import type { WorkerOptions } from "#server/WorkerOptions.ts";

export interface JobReadOptions {
	readonly after?: string;
	readonly data?: object;
	readonly db?: ClientDatabase;
	readonly id?: string;
	readonly key?: string;
	readonly limit?: number;
	readonly queued?: boolean;
}

export interface ClientQueueOptions extends Omit<QueueOptions, "policy"> {
	readonly deadLetter?: string;
	readonly notify?: boolean;
	readonly policy?: string;
}

export type JobTarget = string | string[] | { id: string; retryCount: number } | { id: string; retryCount: number }[];
export interface ClientConnectionOptions {
	readonly db?: ClientDatabase;
}
export interface ClientSendOptions extends EnqueueOptions, ClientConnectionOptions {}
export interface PgBossClient {
	readonly complete: (name: string, id: JobTarget, data?: object | null, options?: ClientConnectionOptions) => Promise<object>;
	readonly createQueue: (name: string, options?: ClientQueueOptions) => Promise<void>;
	readonly deleteQueue: (name: string) => Promise<void>;
	readonly fail: (name: string, id: JobTarget, data?: object | null, options?: ClientConnectionOptions) => Promise<object>;
	readonly findJobs: (name: string, options?: JobReadOptions) => Promise<readonly Job<unknown>[]>;
	readonly getDb: () => ClientDatabase;
	readonly getQueue: (name: string) => Promise<ClientQueueOptions | null>;
	readonly getSchedules: (name?: string, key?: string) => Promise<EngineSchedule[]>;
	readonly getWipData: () => { id: string; workId: string; name: string; count: number }[];
	readonly notifyWorker: (workerId: string) => void;
	readonly offWork: (name: string, options?: { id?: string; wait?: boolean }) => Promise<void>;
	readonly on: (event: "error", listener: (error: Error) => void) => unknown;
	readonly retry: (name: string, id: string | string[], options?: ClientConnectionOptions) => Promise<object>;
	readonly schedule: (name: string, cron: string, data?: object | null, options?: ScheduleOptions) => Promise<void>;
	readonly send: (name: string, data?: object | null, options?: ClientSendOptions) => Promise<string | null>;
	readonly start: () => Promise<unknown>;
	readonly stop: (options?: StopOptions) => Promise<void>;
	readonly update: (name: string, data: undefined, options: ClientSendOptions) => Promise<unknown>;
	readonly updateQueue: (
		name: string,
		options: Omit<QueueOptions, "policy" | "retryDelayMax"> & {
			deadLetter?: string | null;
			notify?: boolean;
			retryDelayMax?: number | null;
		},
	) => Promise<void>;
	readonly work: (
		name: string,
		options: WorkerOptions & {
			readonly batchSize: 1;
			readonly burstWhenBatchFull: boolean;
			readonly includeMetadata: boolean;
			readonly notifyPollingIntervalSeconds: number;
		},
		handler: (jobs: readonly WorkerJob<unknown>[]) => Promise<unknown>,
	) => Promise<string>;
}

export type PgBossClientFactory = (options: ClientOptions) => PgBossClient;
