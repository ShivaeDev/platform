import { expect } from "vitest";
import { command } from "#test/command.ts";

command.it("interrupting a running command stops its child process", [], function* ({ childRunning, interrupt, startWaiting }) {
	yield* startWaiting();
	expect(yield* childRunning()).toBe(true);

	yield* interrupt();

	expect(yield* childRunning()).toBe(false);
});
