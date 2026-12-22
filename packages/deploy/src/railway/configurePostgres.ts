import { type DatabaseConfig, image, postgres } from "railway/iac";
import { postgresStartCommand } from "#railway/postgresStartCommand.ts";

export type PostgresConfig = Omit<DatabaseConfig, "volume"> & {
	limits: { cpu: number; memoryBytes: number };
};

export function configurePostgres(name: string, { limits, ...config }: PostgresConfig) {
	const database = postgres(name, config);
	database.deploy = {
		...database.deploy,
		limitOverride: { containers: limits },
		startCommand: postgresStartCommand(),
	};
	database.source = image(database.image, { autoUpdates: { type: "minor" } });
	return database;
}
