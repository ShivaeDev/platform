import { ConfigProvider } from "effect";
import type { AppDescription } from "@shivaedev/server/AppDescription.ts";
import { app } from "#server/app.ts";

// Many stories share one PostgreSQL, so each process opens few connections.
export const testApp = { ...app, database: { ...app.database, maxConnections: 3 } } satisfies AppDescription;

export function environment(env: Readonly<Record<string, string>>) {
	return ConfigProvider.layer(ConfigProvider.fromEnv({ env }));
}
