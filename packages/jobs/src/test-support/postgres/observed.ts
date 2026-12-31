import type { PgBoss } from "pg-boss";
import type { DatabaseEngine } from "#test/postgres/databaseEngine.ts";
import { notifyWork } from "#test/workers.ts";

function observeStops(engine: DatabaseEngine, client: PgBoss): PgBoss {
	const offWork = client.offWork.bind(client);
	const stop = client.stop.bind(client);
	const watched: Pick<PgBoss, "offWork" | "stop"> = {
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

export function observed(engine: DatabaseEngine, client: PgBoss): PgBoss {
	engine.clientsCreated += 1;
	return observeStops(engine, client);
}
