import { expect } from "vitest";
import { cancellation } from "#test/cancellation.ts";

cancellation.it("Ctrl-C during setup stops the client command it is running", [], function* ({ cancel, commandRunning, start }) {
	yield* start();
	expect(yield* commandRunning()).toBe(true);

	yield* cancel();

	expect(yield* commandRunning()).toBe(false);
});
