import { Schema } from "effect";
import { expect } from "vitest";
import { defineQueue } from "#server/definition.ts";
import { schemaKit } from "#test/schema/kit.ts";
import { enqueuedBy, installedBeforeDeadLetterResolution, ran } from "#test/schema/traits.ts";
import { worker } from "#test/workers.ts";

const Mail = defineQueue({ name: "mail", queue: { retryLimit: 0 }, schema: Schema.Struct({}) });
const SCHEMA = "mail_jobs";

schemaKit.it(
	"migrating a schema from before dead-letter resolution clears copies whose original already succeeded and keeps an unretried failure",
	[
		installedBeforeDeadLetterResolution(SCHEMA),
		ran("app", [worker(Mail, { fails: "Delivery rejected" }, "succeeds")], { migrate: false, schema: SCHEMA }),
		enqueuedBy(Mail, {}, "mail 42", "app"),
		enqueuedBy(Mail, {}, "mail 7", "app"),
	],
	function* ({ listedNames, migrateSchema, retry, untilIdle, untilJob }) {
		yield* untilIdle("app");
		yield* retry("app", "mail 42");
		yield* untilJob("mail 42", "completed");
		expect((yield* listedNames("app", "dead-lettered", Mail)).toSorted()).toStrictEqual(["copy of mail 42", "copy of mail 7"]);

		yield* migrateSchema(SCHEMA);

		expect(yield* listedNames("app", "dead-lettered", Mail)).toStrictEqual(["copy of mail 7"]);
	},
);
