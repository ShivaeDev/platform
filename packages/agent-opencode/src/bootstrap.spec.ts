import { expect } from "@effect/vitest";
import { bootstrap } from "#test/bootstrap.ts";

bootstrap.it("a missing executable reports backend unavailability", [], function* ({ startWithoutExecutable }) {
	const outcome = yield* startWithoutExecutable();

	expect(outcome).toMatchObject({ backend: "opencode", outcome: "backend unavailable" });
});

bootstrap.it("a server that exits without printing its address reports why", [], function* ({ startWithSilentExecutable }) {
	const outcome = yield* startWithSilentExecutable("no provider configured", 3);

	expect(outcome).toStrictEqual({
		backend: "opencode",
		message: "opencode serve exited with 3: no provider configured\n",
		outcome: "backend unavailable",
	});
});
