import { Context, type Effect, type Scope } from "effect";
import type { PgBossClient, PgBossClientFactory } from "#server/adapters/client.ts";
import type { ClientOptions, StopOptions } from "#server/clientOptions.ts";
import type { PgBossError } from "#server/error.ts";

export interface AcquireClientOptions {
	readonly clientFactory: PgBossClientFactory;
	readonly constructor: ClientOptions;
}

export interface AcquiredClient {
	readonly client: PgBossClient;
}

export class ClientEngine extends Context.Service<
	ClientEngine,
	{
		readonly acquire: (
			options: AcquireClientOptions,
			report: (error: Error) => void,
			stop?: StopOptions,
		) => Effect.Effect<AcquiredClient, PgBossError, Scope.Scope>;
	}
>()("@shivaedev/jobs/ClientEngine") {}
