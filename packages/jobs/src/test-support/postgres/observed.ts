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

export function observed(engine: DatabaseEngine, client: PgBossClient): PgBossClient {
	engine.clientsCreated += 1;
	return observeStops(engine, client);
}
