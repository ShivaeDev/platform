import { Effect, Schema } from "effect";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { defineQueue } from "#server/definition.ts";
import { database } from "#test/postgres/database.ts";
import { running } from "#test/postgres/traits.ts";

const Notes = defineQueue({ name: "notes", schema: Schema.Struct({ id: Schema.NumberFromString }) });

database.it(
	"a jobs backend closes after its lifetime and a subsequent enqueue succeeds on a replacement",
	[
		running("app", [Notes], {
			controller: "none",
			idleTimeoutMillis: 0,
			max: 1,
			maxLifetimeSeconds: 1,
			schedule: false,
			supervise: false,
		}),
	],
	function* ({ answered, backendHeld, backendIsConnected, backendPid, backendReturned, enqueue, untilBackendDisconnects }) {
		const before = yield* backendHeld("app");
		expect(yield* backendIsConnected(before)).toBe(true);

		yield* backendReturned("app");
		yield* untilBackendDisconnects(before);

		yield* enqueue("app", Notes, { id: 1 }, { as: "note 1" });
		yield* outcomes([
			["job answer", () => answered(), "note 1"],
			["backend replaced", () => Effect.map(backendPid("app"), (pid) => pid !== before), true],
		]);
	},
);
