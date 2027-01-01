import type { AppDescription } from "@shivaedev/server/AppDescription.ts";
import { appModules } from "@shivaedev/server/appModules.ts";
import { modules } from "#generated/server/modules.ts";
import { AppAuth } from "#server/AppAuth.ts";

// What Platform needs to start the server. The database settings fit a PostgreSQL with 256 MB of memory, and the web process runs the background jobs
// too.
export const app = {
	auth: AppAuth,
	database: { settings: { jit: "off", "max_connections": "100", "shared_buffers": "32MB" } },
	jobs: { runIn: "web" },
	modules: appModules(modules),
} satisfies AppDescription;
