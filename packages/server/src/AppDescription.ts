import type { Effect, Layer } from "effect";
import type { HttpRouter } from "effect/http";
import type { RpcGroup } from "effect/rpc";
import type { SessionPolicy } from "@shivaedev/identity/server/SessionPolicy.ts";
import type { PostgresSettings } from "@shivaedev/sql/postgresSettings.ts";
import type { ModuleLayer } from "#AppModule.ts";
import type { DuplicateModuleQueue } from "#DuplicateModuleQueue.ts";
import type { MigrationOptions } from "#MigrationOptions.ts";

export interface AppDescription {
	readonly database: DescribedDatabase;
	readonly jobs?: DescribedJobs;
	readonly modules?: Effect.Effect<DescribedModules, DuplicateModuleQueue>;
	// Built before the database is opened, so it can refuse a start that would fail later.
	readonly preflight?: ModuleLayer;
	readonly replacements?: ModuleLayer;
	readonly sensitiveKeys?: readonly string[];
}

export interface DescribedDatabase {
	readonly maxConnections?: number;
	// An app in production keeps the table its first deployment wrote. Under another name every migration would run again.
	readonly migrationsTable?: string;
	readonly settings?: PostgresSettings;
}

export interface DescribedJobs {
	readonly client: ModuleLayer;
	readonly runIn: "web" | "worker";
	readonly services?: ModuleLayer;
}

export interface DescribedModules {
	readonly admin: { readonly documents: Layer.Layer<never, never, HttpRouter.HttpRouter | SessionPolicy> };
	readonly group: RpcGroup.Any;
	readonly handlers: ModuleLayer;
	readonly migrations: Pick<MigrationOptions<unknown, unknown>, "components" | "loader">;
	readonly requestServices: Layer.Layer<never, never, unknown>;
	readonly services: ModuleLayer;
	readonly workers: ModuleLayer;
}
