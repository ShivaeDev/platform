import { Effect } from "effect";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { runRegistry } from "#test/runRegistry.ts";

runRegistry.it(
	"past 10,000 newer operations the oldest finished attempt is forgotten, accepted again and reconciled as uncertain",
	[],
	function* ({ acknowledge, claim, claimMany, open, reconcile, unknownReason }) {
		yield* claim("oldest");
		yield* acknowledge("oldest");
		yield* claim("in-flight");
		yield* open("in-flight");

		yield* claimMany(10_000, "newer");

		yield* outcomes([
			["oldest reconciles", () => reconcile("oldest"), { operationId: "oldest", reason: yield* unknownReason(), type: "uncertain" }],
			["oldest resubmission", () => claim("oldest"), "claimed"],
			["open run resubmission", () => claim("in-flight"), "scripted: operation already attempted; reconcile instead"],
			["newest resubmission", () => claim("newer-9999"), "scripted: operation already attempted; reconcile instead"],
		]);
	},
);

runRegistry.it(
	"an attempt is refused for a day after its evidence, then accepted again and reconciled as uncertain",
	[],
	function* ({ acknowledge, claim, reconcile, timePasses, unknownReason }) {
		yield* claim("change");
		yield* acknowledge("change");

		yield* timePasses("23 hours");
		const withinDay = yield* claim("change");
		const evidenceWithinDay = yield* reconcile("change");
		yield* timePasses("2 hours");

		yield* outcomes([
			["resubmission within a day", () => Effect.succeed(withinDay), "scripted: operation already attempted; reconcile instead"],
			[
				"evidence within a day",
				() => Effect.succeed(evidenceWithinDay),
				{ receipt: { backend: "scripted", operationId: "change", reference: { value: "run:change", version: 1 } }, type: "accepted" },
			],
			["evidence after a day", () => reconcile("change"), { operationId: "change", reason: yield* unknownReason(), type: "uncertain" }],
			["resubmission after a day", () => claim("change"), "claimed"],
		]);
	},
);
