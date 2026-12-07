import { Effect } from "effect";
import type { VolumeNode } from "railway/iac";
import { checkPostgresImage } from "#railway/checkPostgresImage.ts";
import { configurePostgres, type PostgresConfig } from "#railway/configurePostgres.ts";

export type DatabaseServiceConfig = PostgresConfig & {
	volume: VolumeNode;
};

export const databaseService = Effect.fn("RailwayPostgres.databaseService")(function* (name: string, { volume, ...config }: DatabaseServiceConfig) {
	const database = configurePostgres(name, config);
	yield* checkPostgresImage(database.image);
	return { database, resources: [database, volume] };
});
