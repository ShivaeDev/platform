import { expect } from "vitest";
import { schemaKit } from "#test/schema/kit.ts";
import { installedByPgBoss } from "#test/schema/traits.ts";

schemaKit.it(
	"a schema that only pg-boss installed is not ready, naming everything this package adds, until migration installs it",
	[installedByPgBoss("mail_jobs")],
	function* ({ answered, checkSchema, migrateSchema }) {
		yield* checkSchema("mail_jobs");
		expect(yield* answered()).toContain(
			`schema mail_jobs, missing ${[
				"dead-letter resolution trigger",
				"effect_job_changed()",
				"effect_job_changed trigger",
				"effect_job_deferral",
				"effect_job_deferral_keep_until",
				"effect_stately_deferral()",
				"effect_stately_deferral trigger",
			].join(", ")}`,
		);

		yield* migrateSchema("mail_jobs");

		yield* checkSchema("mail_jobs");
		expect(yield* answered()).toBe("done");
	},
);
