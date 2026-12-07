import type { ScheduleDefinition } from "#server/definition.ts";
import { DEFAULT_MAX_DEFERRALS, nativeQueueOptions } from "#server/definitionOptions.ts";
import type { ScheduleOptions } from "#server/enqueueOptions.ts";
import type { QueueOptions } from "#server/queueOptions.ts";
import type { WorkerOptions } from "#server/workerOptions.ts";

export interface DefineScheduleOptions<TName extends string> {
	readonly cron: string;
	readonly label?: string;
	readonly name: TName;
	readonly queue?: QueueOptions;
	readonly schedule?: ScheduleOptions;
	readonly worker?: WorkerOptions;
}

export function defineSchedule<const TName extends string>(options: DefineScheduleOptions<TName>): ScheduleDefinition<TName> {
	const definition: ScheduleDefinition<TName> = {
		_tag: "ScheduleDefinition",
		...(options.label === undefined ? {} : { label: options.label }),
		cron: options.cron,
		maxDeferrals: options.queue?.maxDeferrals ?? DEFAULT_MAX_DEFERRALS,
		name: options.name,
		queueOptions: nativeQueueOptions(options.queue),
		run: (effect) =>
			Object.freeze({
				_tag: "ScheduledWorker" as const,
				effect,
				schedule: definition,
			}),
		scheduleOptions: Object.freeze({ tz: "UTC", ...options.schedule }),
		workerOptions: Object.freeze({ batchSize: 10, burstWhenBatchFull: true, ...options.worker }),
	};
	return Object.freeze(definition);
}
