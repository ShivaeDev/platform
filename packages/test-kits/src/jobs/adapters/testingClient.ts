import { enableClockOverride, PgBoss } from "pg-boss";
import type { ClientOptions } from "@shivaedev/jobs/server/clientOptions.ts";
import type { EngineClient } from "@shivaedev/jobs/server/engineClient.ts";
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
	const createQueue = client.createQueue.bind(client);
	const send = client.send.bind(client);
	const start = client.start.bind(client);
	const stop = client.stop.bind(client);
	const updateQueue = client.updateQueue.bind(client);
	function withRetryPolicy<TOptions extends { readonly retryDelayMax?: number | null }>(settings: TOptions) {
		if (retryPolicy === undefined) {
			return settings;
		}
		const { retryDelayMax: _backoffCeiling, ...rest } = settings;
		return { ...rest, ...retryPolicy };
	}
	const overrides: Pick<EngineClient, "createQueue" | "send" | "start" | "stop" | "updateQueue"> = {
		createQueue: (name, settings = {}) => {
			if (settings.deadLetter !== undefined) {
				queues.add(name);
			}
			return createQueue(name, withRetryPolicy(settings));
		},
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
		updateQueue: (name, settings) =>
			updateQueue(name, { ...withRetryPolicy(settings), ...(retryPolicy === undefined ? {} : { retryDelayMax: null }) }),
	};
	return Object.assign(client, overrides);
}
