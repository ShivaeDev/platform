import type { JobReadOptions, PgBossClient } from "#server/adapters/client.ts";
import type { Job } from "#server/job.ts";
import type { ScheduleOptions } from "#server/ScheduleOptions.ts";

export interface EngineSchedule {
	cron: string;
	data?: object;
	key: string;
	name: string;
	options?: ScheduleOptions;
	timezone: string;
}

export interface EngineClient extends PgBossClient {
	readonly emit: (event: "error", error: Error) => boolean;
	readonly fail: (name: string, id: string, data?: object | null) => Promise<object>;
	readonly findJobs: <T = unknown>(name: string, options?: JobReadOptions) => Promise<Job<T>[]>;
	readonly schemaVersion: () => Promise<number | null>;
	readonly supervise: (name?: string) => Promise<void>;
	readonly unschedule: (name: string, key?: string) => Promise<void>;
}
