import { Effect } from "effect";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { defineSchedule } from "#server/defineSchedule.ts";
import { defineQueue } from "#server/definition.ts";
import { database } from "#test/postgres/database.ts";
import { running } from "#test/postgres/traits.ts";
import { cleanupSchedule, emailQueue, queueNames } from "#test/queueNames.ts";
import { scheduled, worker } from "#test/workers.ts";

const Emails = defineQueue(emailQueue);
const Cleanup = defineSchedule({ ...cleanupSchedule, cron: "17 3 * * *" });

database.it(
	"a worker uses the browser's declared queue name to handle an email",
	[running("app", [worker(Emails, "succeeds")], { queueNames: [emailQueue.name] })],
	function* ({ enqueue, untilFinished, handled }) {
		yield* enqueue("app", Emails, { userId: 42 }, { as: "welcome" });
		yield* untilFinished(Emails, 1);

		expect(yield* handled(Emails)).toStrictEqual([{ userId: 42 }]);
	},
);

database.it(
	"health exposes the browser's names for producer queues and schedules regardless of declaration order",
	[running("app", [scheduled(Cleanup, "succeeds"), Emails], { queueNames })],
	function* ({ ask, answered }) {
		yield* ask("app", "report registered names", (jobs) => jobs.health().pipe(Effect.map((health) => health.jobs.map(({ name }) => name))));

		expect(yield* answered()).toStrictEqual([cleanupSchedule.name, emailQueue.name]);
	},
);

database.it(
	"a server queue the browser does not declare, or a declared name without a server queue, fails boot naming it",
	[],
	function* ({ start, startup }) {
		yield* start("undeclared", [Emails], { queueNames: [] });
		yield* start("missing", [Emails], { queueNames });

		yield* outcomes([
			["undeclared queue", () => startup("undeclared"), `queue declaration mismatch: missing [], unexpected [${emailQueue.name}]`],
			["missing queue", () => startup("missing"), `queue declaration mismatch: missing [${cleanupSchedule.name}], unexpected []`],
		]);
	},
);
