import { existsSync } from "node:fs";
import process from "node:process";
import { fileURLToPath } from "node:url";
import { defaultClientConditions } from "vite";
import type { ViteUserConfig } from "vitest/config";
import { type TestProjectsOptions, testProjects } from "@shivaedev/quality/adapters/testProjects.ts";
import { SOURCE_CONDITIONS } from "#sourceConditions.ts";

const ENVIRONMENT_FILE = ".env.local";

export function appTestConfig(options: TestProjectsOptions = {}): ViteUserConfig {
	if (existsSync(ENVIRONMENT_FILE)) {
		process.loadEnvFile(ENVIRONMENT_FILE);
	}
	// Not Vite's server defaults, whose module condition picks builds with extensionless imports that Node then fails to load.
	const server = { resolve: { conditions: [...SOURCE_CONDITIONS, "node", "development|production"] } };
	return {
		// Vitest loads the global setup in its own environment, which needs the same conditions to find the generator's sources.
		environments: { "__vitest__": server },
		resolve: { conditions: [...SOURCE_CONDITIONS, ...defaultClientConditions] },
		ssr: server,
		test: {
			...testProjects(options),
			globalSetup: [fileURLToPath(import.meta.resolve("#adapters/vitest/setup.ts"))],
			server: { deps: { inline: [/^@shivaedev\//u] } },
		},
	};
}
