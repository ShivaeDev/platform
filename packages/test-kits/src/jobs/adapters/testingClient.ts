import { enableClockOverride, PgBoss } from "pg-boss";
import type { ClientOptions } from "@shivaedev/jobs/server/clientOptions.ts";
import type { EngineClient } from "@shivaedev/jobs/server/engineClient.ts";
import { deadLetterQueueName } from "@shivaedev/jobs/server/health.ts";
import type { PgBossTestingOptions } from "#jobs/testing.ts";

export interface TestingControls {
	readonly failures: Set<string>;
	readonly queues: Set<string>;
	readonly retryPolicy: PgBossTestingOptions["retryPolicy"];
	readonly started: (client: EngineClient) => Promise<void>;
	readonly stopping: () => Promise<void>;
}

export function testingClient(options: ClientOptions, { failures, queues, retryPolicy, started, stopping }: TestingControls): EngineClient {
	const client = new PgBoss(options);
	const getQueues = client.getQueues.bind(client);
	const schedule = client.schedule.bind(client);
	const send = client.send.bind(client);
	const start = client.start.bind(client);
	const stop = client.stop.bind(client);
	const overrides: Pick<EngineClient, "getQueues" | "schedule" | "send" | "start" | "stop"> = {
		// Every start reads the queues it needs, each with the queue of its dead letters.
		getQueues: (names) => {
			for (const name of names.filter((candidate) => names.includes(deadLetterQueueName(candidate)))) {
				queues.add(name);
			}
			return getQueues(names);
		},
		schedule: (name, cron, data, settings = {}) => schedule(name, cron, data, { ...settings, ...retryPolicy }),
		send: async (name, data, settings = {}) => {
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
		stop: async (settings) => {
			await Promise.all([stopping(), stop(settings)]);
		},
	};
	return Object.assign(client, overrides);
}
