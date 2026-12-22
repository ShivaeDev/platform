import { Schema } from "effect";
import { expect } from "vitest";
import { defineQueue } from "#server/definition.ts";
import { database } from "#test/postgres/database.ts";
import { releaseHeld } from "#test/postgres/releaseTraits.ts";
import { running } from "#test/postgres/traits.ts";
import { worker } from "#test/workers.ts";

const Orders = defineQueue({ name: "ready", schema: Schema.Struct({}) });

database.it("a runtime with only queue definitions logs no readiness", [running("producer", [Orders])], function* ({ logged }) {
	expect(yield* logged("producer")).toStrictEqual([]);
});

database.it(
	"a runtime started while another deployment holds the release logs its readiness when the release returns, and not again when it resumes later",
	[releaseHeld("another deployment"), running("app", [worker(Orders, "succeeds")])],
	function* ({ handOverRelease, takeBackRelease, timeline, untilHandedOver }) {
		expect(yield* timeline("app")).toStrictEqual([]);

		yield* takeBackRelease();
		yield* handOverRelease();
		yield* untilHandedOver();
		yield* takeBackRelease();

		expect(yield* timeline("app")).toStrictEqual([
			"app: Worker ready to take jobs",
			"app: Workers paused for another database release",
			"app: Workers resumed for database release",
		]);
	},
);
