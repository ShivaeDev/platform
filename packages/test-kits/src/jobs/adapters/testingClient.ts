import { type ConstructorOptions, enableClockOverride, PgBoss, type ScheduleOptions, type SendOptions, type StopOptions } from "pg-boss";
import { deadLetterQueueName } from "@shivaedev/jobs/server/health.ts";
import type { PgBossTestingOptions } from "#jobs/testing.ts";

export interface TestingControls {
	readonly failures: Set<string>;
	readonly queues: Set<string>;
	readonly retryPolicy: PgBossTestingOptions["retryPolicy"];
	readonly started: (client: PgBoss) => Promise<void>;
	readonly stopping: () => Promise<void>;
}

export function testingClient(options: ConstructorOptions, { failures, queues, retryPolicy, started, stopping }: TestingControls): PgBoss {
	const client = new PgBoss(options);
	const getQueues = client.getQueues.bind(client);
	const schedule = client.schedule.bind(client);
	const send = client.send.bind(client);
	const start = client.start.bind(client);
	const stop = client.stop.bind(client);
	return Object.assign(client, {
		// Every start reads the queues it needs, each with the queue of its dead letters.
		getQueues: (names: string[]) => {
			for (const name of names.filter((candidate) => names.includes(deadLetterQueueName(candidate)))) {
				queues.add(name);
			}
			return getQueues(names);
		},
		schedule: (name: string, cron: string, data?: object | null, settings: ScheduleOptions = {}) =>
			schedule(name, cron, data, { ...settings, ...retryPolicy }),
		send: async (name: string, data?: object | null, settings: SendOptions = {}) => {
			if (failures.delete(name)) {
				throw new Error("Injected pg-boss send failure");
			}
			if (options.clock !== undefined) {
				// The app's own transaction runs on a connection that reads real time until it opts in to pg-boss's test clock.
				await settings.db?.executeSql(enableClockOverride());
			}
			return send(name, data, { ...settings, ...retryPolicy });
		},
		start: async () => {
			const result = await start();
			await started(client);
			return result;
		},
		stop: async (settings?: StopOptions) => {
			await Promise.all([stopping(), stop(settings)]);
		},
	});
}
