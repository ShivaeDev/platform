import { Redacted } from "effect";
import type { PostgresTestDatabaseService } from "@shivaedev/test-sql/server/database.ts";

// The settings a deployment of the notes app has: its database, any free port and the commit it was built from.
export function settingsFor({ url }: Pick<PostgresTestDatabaseService, "url">): Record<string, string> {
	return { "DATABASE_URL": Redacted.value(url), "PORT": "0", "RAILWAY_GIT_COMMIT_SHA": "notes 1.0" };
}
