import { type Job, PgBoss, type WorkOptions } from "pg-boss";
import type { PgBossClient } from "#server/adapters/client.ts";
import type { DatabaseEngine } from "#test/postgres/databaseEngine.ts";
import { notifyWork } from "#test/workers.ts";

function observeStops(engine: DatabaseEngine, client: PgBossClient): PgBossClient {
	const offWork = client.offWork.bind(client);
	const stop = client.stop.bind(client);
	const watched: Pick<PgBossClient, "offWork" | "stop"> = {
		offWork: (name, options) => {
			engine.pgBossStops.push(`stop working ${name}`);
			notifyWork(engine.work);
			return offWork(name, options);
		},
		stop: (options) => {
			engine.pgBossStops.push("stop");
			notifyWork(engine.work);
			return stop(options);
		},
	};
	return Object.assign(client, watched);
}

// pg-boss returns a claimed batch in no particular order, so stories that name the job a batch reaches first sort it.
function sortBatches(client: PgBossClient): PgBossClient {
	const sorted = {
		work(this: PgBoss, name: string, options: WorkOptions, handler: (jobs: Job<unknown>[]) => Promise<unknown>) {
			return PgBoss.prototype.work.call(this, name, options, (jobs: Job<unknown>[]) =>
				handler([...jobs].sort((left, right) => priorityOf(right) - priorityOf(left))),
			);
		},
	};
	Object.defineProperty(client, "work", { configurable: true, value: sorted.work });
	return client;
}

function priorityOf(job: Job<unknown>): number {
	return "priority" in job && typeof job.priority === "number" ? job.priority : 0;
}

// PostgreSQL picks its deadlock victims itself, so a story that needs this process to be one has its client answer as PostgreSQL would.
function deadlockQueueCreation(engine: DatabaseEngine, client: PgBossClient, times: number) {
	const createQueue = client.createQueue.bind(client);
	let left = times;
	const deadlocked: Pick<PgBossClient, "createQueue"> = {
		createQueue: (name, options) => {
			if (left === 0) {
				return createQueue(name, options);
			}
			left -= 1;
			engine.deadlocks += 1;
			notifyWork(engine.work);
			return Promise.reject(Object.assign(new Error("deadlock detected"), { code: "40P01" }));
		},
	};
	Object.assign(client, deadlocked);
}

export interface Observation {
	readonly handsBatchesOver?: "by priority" | undefined;
	readonly queueCreationDeadlocks?: number | undefined;
}

export function observed(engine: DatabaseEngine, client: PgBossClient, { handsBatchesOver, queueCreationDeadlocks = 0 }: Observation): PgBossClient {
	engine.clientsCreated += 1;
	deadlockQueueCreation(engine, client, queueCreationDeadlocks);
	observeStops(engine, client);
	return handsBatchesOver === undefined ? client : sortBatches(client);
}
