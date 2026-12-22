import { expect } from "vitest";
import { scopedClient } from "#test/scopedClient.ts";

scopedClient.it("closing the owning Scope disconnects its client from PostgreSQL", [], function* ({ acquire, backends, close, untilAcquired }) {
	yield* acquire("app");
	yield* untilAcquired("app");
	expect(yield* backends()).toBeGreaterThan(0);

	yield* close("app");

	expect(yield* backends()).toBe(0);
});

scopedClient.it(
	"interrupting a pending acquisition disconnects its client before its startup response arrives",
	[],
	function* ({ acquire, backends, interrupt, resumeStartup }) {
		yield* acquire("app", { pending: true });
		expect(yield* backends()).toBeGreaterThan(0);

		yield* interrupt("app");

		expect(yield* backends()).toBe(0);
		yield* resumeStartup();
	},
);
