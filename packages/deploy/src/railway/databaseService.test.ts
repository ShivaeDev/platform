import { expect } from "vitest";
import { changedCmd, changedEntrypoint, imageMissing, postgres, registryUnavailable, singleManifest } from "#test-support/postgresStory.ts";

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
	postgres.it("a matching image yields the Railway Postgres image", given, function* ({ defineDatabase }) {
		const { database } = yield* defineDatabase();

		expect(database.source).toMatchObject({ image: "ghcr.io/railwayapp-templates/postgres-ssl:18" });
	});
}

for (const [trait, expected] of [
	[changedEntrypoint, 'received ENTRYPOINT ["/new-entrypoint"]'],
	[changedCmd, 'CMD ["postgres"]'],
] as const) {
	postgres.it(`a changed startup chain refuses the definition: ${expected}`, [trait], function* ({ definitionRefused }) {
		const refused = yield* definitionRefused();

		expect(refused).toContain(expected);
		expect(refused).toContain("Revise the page-cache trim startup chain before deploying");
	});
}

postgres.it("an unavailable registry refuses the definition with its HTTP failure", [registryUnavailable], function* ({ definitionRefused }) {
	expect(yield* definitionRefused()).toBe(
		"Cannot deploy Postgres image ghcr.io/railwayapp-templates/postgres-ssl:18: startup chain verification failed: Registry request failed: HTTP 503",
	);
});

postgres.it("a registry that answers HTTP 404 refuses the definition with that status", [imageMissing], function* ({ definitionRefused }) {
	expect(yield* definitionRefused()).toBe(
		"Cannot deploy Postgres image ghcr.io/railwayapp-templates/postgres-ssl:18: startup chain verification failed: Registry request failed: HTTP 404",
	);
});

postgres.it(
	"a registry that never answers refuses the definition after thirty seconds",
	[],
	function* ({ registryGoesSilent, requestTimeoutPasses, startDefinition }) {
		yield* registryGoesSilent();
		yield* startDefinition();

		expect(yield* requestTimeoutPasses()).toBe(
			"Cannot deploy Postgres image ghcr.io/railwayapp-templates/postgres-ssl:18: startup chain verification failed: Registry request failed: timeout",
		);
	},
);
