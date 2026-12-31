import type { ClientDatabase } from "#server/ClientDatabase.ts";
import type { ClientOptions, StopOptions } from "#server/clientOptions.ts";
import type { EngineSchedule } from "#server/engineClient.ts";
import type { EnqueueOptions } from "#server/enqueueOptions.ts";
import type { Job, WorkerJob } from "#server/job.ts";
import type { QueueOptions } from "#server/queueOptions.ts";
import type { ScheduleOptions } from "#server/ScheduleOptions.ts";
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
	readonly heartbeatSeconds?: number;
	readonly notify?: boolean;
	readonly policy?: string;
}

export interface StoredQueue extends ClientQueueOptions {
	readonly name: string;
}

export interface ClientConnectionOptions {
	readonly db?: ClientDatabase;
}
export interface ClientSendOptions extends EnqueueOptions, ClientConnectionOptions {
	readonly singletonKey?: string;
}
export interface ClientScheduleOptions extends ScheduleOptions {
	readonly missed?: "once";
}
export interface PgBossClient {
	readonly createQueue: (name: string, options?: ClientQueueOptions) => Promise<void>;
	readonly deleteQueue: (name: string) => Promise<void>;
	readonly findJobs: (name: string, options?: JobReadOptions) => Promise<readonly Job<unknown>[]>;
	readonly getDb: () => ClientDatabase;
	readonly getQueues: (names: string[]) => Promise<StoredQueue[]>;
	readonly getSchedules: (name?: string, key?: string) => Promise<EngineSchedule[]>;
	readonly getWipData: () => { id: string; workId: string; name: string; count: number }[];
	readonly notifyWorker: (workerId: string) => void;
	readonly offWork: (name: string, options?: { id?: string; wait?: boolean }) => Promise<void>;
	readonly on: (event: "error", listener: (error: Error) => void) => unknown;
	readonly retry: (name: string, id: string | string[], options?: ClientConnectionOptions) => Promise<object>;
	readonly schedule: (name: string, cron: string, data?: object | null, options?: ClientScheduleOptions) => Promise<void>;
	readonly send: (name: string, data?: object | null, options?: ClientSendOptions) => Promise<string | null>;
	readonly start: () => Promise<unknown>;
	readonly stop: (options?: StopOptions) => Promise<void>;
	readonly update: (name: string, data: undefined, options: ClientSendOptions) => Promise<unknown>;
	readonly updateQueue: (
		name: string,
		options: Omit<QueueOptions, "policy" | "retryDelayMax"> & {
			deadLetter?: string | null;
			heartbeatSeconds?: number;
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
