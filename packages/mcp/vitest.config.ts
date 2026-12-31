import { defineConfig } from "vitest/config";
import { testProjects } from "@shivaedev/quality/adapters/testProjects.ts";
import { drawnTwice } from "@shivaedev/quality/drawnTwice.ts";

export default defineConfig({
	resolve: { conditions: ["@shivaedev/source", "module", "browser", "development|production"] },
	ssr: { resolve: { conditions: ["@shivaedev/source", "node", "development|production"] } },
	test: drawnTwice(testProjects(), ["programConsent"]),
});
