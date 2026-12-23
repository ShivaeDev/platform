import { Effect } from "effect";
import type { VolumeNode } from "railway/iac";
import { checkPostgresImage } from "#railway/checkPostgresImage.ts";
import { configurePostgres, type PostgresConfig } from "#railway/configurePostgres.ts";

export type DatabaseServiceConfig = PostgresConfig & {
	volume: VolumeNode;
};

export const databaseService = Effect.fn("RailwayPostgres.databaseService")(function* (name: string, { volume, ...config }: DatabaseServiceConfig) {
	// Railway reads a database's backup schedules from the database and refuses a plan that names them on a separate volume.
	const { backupSchedules = ["DAILY", "WEEKLY", "MONTHLY"], ...disk } = volume;
	const database = configurePostgres(name, config);
	database.volume = { backupSchedules };
	yield* checkPostgresImage(database.image);
	const { region } = config;
	const defaults = { alerts: { usage: { "80": {}, "95": {}, "100": {} } }, allowOnlineResize: true, ...(region === undefined ? {} : { region }) };
	return { database, resources: [database, { ...disk, config: { ...defaults, ...disk.config } }] };
});
