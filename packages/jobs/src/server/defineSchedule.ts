import type { Effect } from "effect";
import { runScheduleNow } from "#server/adapters/runScheduleNow.ts";
import { clientKey } from "#server/clientKey.ts";
import type { ScheduleDefinition } from "#server/definition.ts";
import type { QueueOptions } from "#server/queueOptions.ts";
import type { ScheduleOptions } from "#server/ScheduleOptions.ts";
import type { WorkerOptions } from "#server/WorkerOptions.ts";

export interface DefineScheduleOptions<TName extends string> {
	readonly cron: string;
	readonly name: TName;
	readonly queue?: QueueOptions;
	readonly schedule?: ScheduleOptions;
	readonly worker?: WorkerOptions;
}

export function defineSchedule<const TName extends string>(options: DefineScheduleOptions<TName>): ScheduleDefinition<TName> {
	const { key, onClient } = clientKey(`schedule ${options.name}`);
	const schedule = Object.assign(key, {
		cron: options.cron,
		name: options.name,
		queueOptions: { ...options.queue },
		scheduleOptions: { tz: "UTC", ...options.schedule },
		workerOptions: { ...options.worker },
	});
	return Object.assign(schedule, {
		run: <E, R>(effect: Effect.Effect<unknown, E, R>) => ({ _tag: "ScheduledWorker" as const, effect, queue: schedule }),
		runNow: onClient(runScheduleNow(schedule)),
	});
}
