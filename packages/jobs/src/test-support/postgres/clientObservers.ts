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

export interface Observation {
	readonly handsBatchesOver?: "by priority" | undefined;
}

export function observed(engine: DatabaseEngine, client: PgBossClient, { handsBatchesOver }: Observation): PgBossClient {
	engine.clientsCreated += 1;
	observeStops(engine, client);
	return handsBatchesOver === undefined ? client : sortBatches(client);
}
