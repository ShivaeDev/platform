import { Effect } from "effect";
import { type DatabaseConfig, image, postgres, type VolumeNode } from "railway/iac";
import { checkPostgresImage } from "#railway/checkPostgresImage.ts";
import { postgresStartCommand } from "#railway/postgresStartCommand.ts";

export type DatabaseServiceConfig = Omit<DatabaseConfig, "volume"> & {
	limits: { cpu: number; memoryBytes: number };
	volume: VolumeNode;
};

export const databaseService = Effect.fn("RailwayPostgres.databaseService")(function* (
	name: string,
	{ limits, volume, ...config }: DatabaseServiceConfig,
) {
	// Railway reads a database's backup schedules from the database and refuses a plan that names them on a separate volume.
	const { backupSchedules = ["DAILY", "WEEKLY", "MONTHLY"], ...disk } = volume;
	const database = postgres(name, config);
	yield* checkPostgresImage(database.image);
	database.deploy = { ...database.deploy, limitOverride: { containers: limits }, startCommand: postgresStartCommand() };
	database.source = image(database.image, { autoUpdates: { type: "minor" } });
	database.volume = { backupSchedules };
	const { region } = config;
	const defaults = { alerts: { usage: { "80": {}, "95": {}, "100": {} } }, allowOnlineResize: true, ...(region === undefined ? {} : { region }) };
	return { database, resources: [database, { ...disk, config: { ...defaults, ...disk.config } }] };
});
