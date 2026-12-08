import { type DatabaseConfig, postgres } from "railway/iac";
import { postgresStartCommand } from "#railway/postgresStartCommand.ts";

export type PostgresConfig = DatabaseConfig & {
	limits: { cpu: number; memoryBytes: number };
};

export function configurePostgres(name: string, { limits, ...config }: PostgresConfig) {
	const database = postgres(name, config);
	database.deploy = {
		...database.deploy,
		limitOverride: { containers: limits },
		startCommand: postgresStartCommand(),
	};
	database.source = { ...database.source, type: "image" };
	return database;
}
