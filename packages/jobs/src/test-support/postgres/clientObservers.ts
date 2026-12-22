import { Deferred, Effect } from "effect";
import { type Job, PgBoss, type WorkOptions } from "pg-boss";
import type { PgBossClient } from "#server/adapters/client.ts";
import type { DatabaseEngine } from "#test/postgres/databaseEngine.ts";
import { notifyWork } from "#test/workers.ts";

export function observeStops(engine: DatabaseEngine, client: PgBossClient): PgBossClient {
	const offWork = client.offWork.bind(client);
	const stop = client.stop.bind(client);
	const observed: Pick<PgBossClient, "offWork" | "stop"> = {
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
	return Object.assign(client, observed);
}

// pg-boss returns a claimed batch in no particular order, so stories that name the job a batch reaches first sort it.
export function sortBatches(client: PgBossClient): PgBossClient {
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

export function pauseChangeNotifications(engine: DatabaseEngine, client: PgBossClient, gate: string) {
	const db = client.getDb?.();
	const listen = db?.listen?.bind(db);
	if (db === undefined || listen === undefined) {
		throw new TypeError("This pg-boss client exposes no notifications to pause");
	}
	db.listen = (channel, onNotification, onReconnect) =>
		listen(
			channel,
			(payload) => {
				Effect.runFork(Deferred.await(engine.work.gate(gate).opened).pipe(Effect.andThen(Effect.sync(() => onNotification(payload)))));
			},
			onReconnect,
		);
}

export function refuseRetryLimits(client: PgBossClient, message: string) {
	const db = client.getDb?.();
	if (db === undefined) {
		throw new TypeError("This pg-boss client exposes no database to refuse");
	}
	const executeSql = db.executeSql.bind(db);
	db.executeSql = (text, values) => (/SET retry_limit = retry_count/u.test(text) ? Promise.reject(new Error(message)) : executeSql(text, values));
}

export function pauseCompletion(engine: DatabaseEngine, client: PgBossClient, gate: string) {
	const db = client.getDb?.();
	if (db === undefined) {
		throw new TypeError("This pg-boss client exposes no database to pause");
	}
	const executeSql = db.executeSql.bind(db);
	let paused = false;
	db.executeSql = async (text, values) => {
		if (!paused && /SET completed_on = \S+, state = 'completed'/u.test(text.replace(/\s+/gu, " "))) {
			paused = true;
			const { entered, opened, passed } = engine.work.gate(gate);
			Deferred.doneUnsafe(entered, Effect.void);
			await Effect.runPromise(Deferred.await(opened));
			const result = await executeSql(text, values);
			Deferred.doneUnsafe(passed, Effect.void);
			return result;
		}
		return executeSql(text, values);
	};
}
