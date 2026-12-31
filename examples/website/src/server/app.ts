import type { AppDescription } from "@shivaedev/server/AppDescription.ts";
import { appModules } from "@shivaedev/server/appModules.ts";
import { modules } from "#generated/server/modules.ts";
import { AppAuth } from "#server/AppAuth.ts";

export const app = {
	auth: AppAuth,
	database: { settings: { jit: "off", "max_connections": "100", "shared_buffers": "32MB" } },
	jobs: { runIn: "web" },
	modules: appModules(modules),
} satisfies AppDescription;
