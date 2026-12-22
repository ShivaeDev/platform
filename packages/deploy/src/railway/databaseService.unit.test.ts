import { expect, it } from "vitest";
import { configurePostgres } from "#railway/configurePostgres.ts";

it("PostgreSQL carries its explicit limits and region", () => {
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
});
