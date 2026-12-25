import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { postgresStartCommand } from "#railway/postgresStartCommand.ts";
import { postgres, registryUnavailable, singleManifest } from "#test-support/postgresStory.ts";

postgres.it(
	"the database and its volume are two declared nodes with no attachment, the volume sits in the database's region with the app's own alert, and the daily backups the app names on its volume move to the database",
	[],
	function* ({ defineDatabase }) {
		const { resources } = yield* defineDatabase();

		expect(resources.map(({ address }) => address)).toStrictEqual(["database.Postgres", "volume.postgres-volume"]);
		expect(resources[1]).toStrictEqual({
			address: "volume.postgres-volume",
			config: { alerts: { usage: { "90": {} } }, allowOnlineResize: true, region: "europe-west4", "sizeMB": 5000 },
			name: "postgres-volume",
			type: "volume",
		});
		expect(resources[0]).toHaveProperty("volume", { backupSchedules: ["DAILY"] });
		expect(resources[0]).not.toHaveProperty("volumeAttachments");
		expect(resources[0]).not.toHaveProperty("volumeMounts");
	},
);

for (const given of [[], [singleManifest]]) {
	postgres.it("a matching image yields Railway's Postgres in the app's region and with the app's limits", given, function* ({ defineDatabase }) {
		const { database } = yield* defineDatabase();

		expect(database).toMatchObject({
			deploy: {
				limitOverride: { containers: { cpu: 1, memoryBytes: 536_870_912 } },
				multiRegionConfig: { "europe-west4": { numReplicas: 1 } },
				startCommand: postgresStartCommand(),
			},
			source: { image: "ghcr.io/railwayapp-templates/postgres-ssl:18" },
		});
	});
}

postgres.it(
	"an image that starts differently, by its entrypoint on one platform or by its command, refuses the definition and says what to revise",
	[],
	function* ({ definitionRefused, imageStartsWith }) {
		yield* imageStartsWith({ entrypoint: ["/new-entrypoint"] });
		const entrypoint = yield* definitionRefused();
		yield* imageStartsWith({ cmd: ["postgres"] });
		const command = yield* definitionRefused();

		yield* outcomes([
			["another entrypoint", entrypoint, expect.stringContaining('received ENTRYPOINT ["/new-entrypoint"]')],
			["another command", command, expect.stringContaining('CMD ["postgres"]. Revise the page-cache trim startup chain before deploying')],
		]);
	},
);

postgres.it("an unavailable registry refuses the definition with its HTTP failure", [registryUnavailable], function* ({ definitionRefused }) {
	expect(yield* definitionRefused()).toBe(
		"Cannot deploy Postgres image ghcr.io/railwayapp-templates/postgres-ssl:18: startup chain verification failed: Registry request failed: HTTP 503",
	);
});
