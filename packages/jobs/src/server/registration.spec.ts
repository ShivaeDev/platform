import { Schema } from "effect";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { defineSchedule } from "#server/defineSchedule.ts";
import { defineQueue } from "#server/definition.ts";
import { runtime } from "#test/runtime/kit.ts";
import { scheduled, worker } from "#test/workers.ts";

const Duplicate = defineQueue({ name: "duplicate", schema: Schema.Struct({}) });
const DuplicateSchedule = defineSchedule({ cron: "17 3 * * *", name: "duplicate" });
const InvalidDeferrals = defineQueue({ name: "invalid-deferrals", queue: { maxDeferrals: -1 }, schema: Schema.Struct({}) });

runtime.it("a negative maxDeferrals fails when the jobs runtime starts", [], function* ({ failureMessage, start, startup }) {
	yield* start("app", [InvalidDeferrals]);

	yield* outcomes([
		["app runtime", () => startup("app"), "died"],
		["declaration failure", () => failureMessage("app"), "maxDeferrals must be a nonnegative safe integer"],
	]);
});

runtime.it(
	"a queue and a schedule with the same name fail registration before any queue or worker is created",
	[],
	function* ({ clientCalls, failureMessage, start, startup }) {
		yield* start("app", [worker(Duplicate, "succeeds"), scheduled(DuplicateSchedule, "succeeds")]);

		yield* outcomes([
			["app runtime", () => startup("app"), "register failed with pg-boss job names must be unique"],
			["client calls", () => clientCalls(), ["start", "stop"]],
			["failure message", () => failureMessage("app"), "pg-boss register failed: TypeError"],
		]);
	},
);
