import { expect } from "vitest";
import { scopedClient } from "#test/scopedClient.ts";

for (const client of ["default", "testing"] as const) {
	scopedClient.it(
		`closing the owning Scope disconnects the ${client} client from PostgreSQL`,
		[],
		function* ({ acquire, backends, close, untilAcquired }) {
			yield* acquire("app", { client });
			yield* untilAcquired("app");
			expect(yield* backends()).toBeGreaterThan(0);

			yield* close("app");

			expect(yield* backends()).toBe(0);
		},
	);

	scopedClient.it(
		`interrupting a pending acquisition disconnects the ${client} client before its startup response arrives`,
		[],
		function* ({ acquire, backends, interrupt, resumeStartup }) {
			yield* acquire("app", { client, pending: true });
			expect(yield* backends()).toBeGreaterThan(0);

			yield* interrupt("app");

			expect(yield* backends()).toBe(0);
			yield* resumeStartup();
		},
	);
}
