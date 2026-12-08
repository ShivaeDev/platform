import { expect, it } from "vitest";
import { configurePostgres } from "#railway/configurePostgres.ts";

it("PostgreSQL carries explicit limits and leaves API-managed schedules out of IaC", () => {
	const database = configurePostgres("Postgres", {
		limits: { cpu: 2, memoryBytes: 1_073_741_824 },
		region: "europe-west4",
	});

	expect(database).toMatchObject({
		deploy: {
			limitOverride: { containers: { cpu: 2, memoryBytes: 1_073_741_824 } },
			multiRegionConfig: { "europe-west4": { numReplicas: 1 } },
		},
		engine: "postgres",
	});
	expect(database.source).not.toHaveProperty("autoUpdates");
});
