import type { Effect, Layer } from "effect";
import type { RpcGroup } from "effect/rpc";
import type { JobsEntry } from "@shivaedev/admin/jobs/entry.ts";
import type { AuthSchemaDeclaration, RoleTables } from "@shivaedev/identity/server/better-auth/define.ts";
import type { PostgresSettings } from "@shivaedev/sql/postgresSettings.ts";
import type { ModuleLayer } from "#AppModule.ts";
import type { DuplicateModuleQueue } from "#DuplicateModuleQueue.ts";
import type { MigrationOptions } from "#MigrationOptions.ts";

export interface AppDescription {
	readonly auth?: DescribedAuth;
	readonly database: DescribedDatabase;
	readonly jobs?: DescribedJobs;
	readonly modules?: Effect.Effect<DescribedModules, DuplicateModuleQueue>;
	// Built before the database is opened, so it can refuse a start that would fail later.
	readonly preflight?: ModuleLayer;
	readonly replacements?: ModuleLayer;
	readonly sensitiveKeys?: readonly string[];
}

export interface DescribedAuth extends AuthSchemaDeclaration {
	readonly roles?: RoleTables<string>["roles"] | undefined;
}

export type RoleAuth = DescribedAuth & { readonly roles: NonNullable<DescribedAuth["roles"]> };

export interface DescribedDatabase {
	readonly maxConnections?: number;
	// An app in production keeps the table its first deployment wrote. Under another name every migration would run again.
	readonly migrationsTable?: string;
	readonly settings?: PostgresSettings;
}

export interface DescribedJobs {
	readonly maxConnections?: number;
	readonly runIn: "web" | "worker";
	readonly schema?: string;
	readonly services?: ModuleLayer;
}

export interface DescribedModules {
	readonly group: RpcGroup.Any;
	readonly handlers: ModuleLayer;
	readonly migrations: Pick<MigrationOptions<unknown, unknown>, "components" | "loader">;
	readonly queues: readonly JobsEntry[];
	readonly requestServices: Layer.Layer<never, never, unknown>;
	readonly services: ModuleLayer;
	readonly workers: ModuleLayer;
}
