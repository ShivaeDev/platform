import { expect } from "@effect/vitest";
import { fetchScreen } from "#test/fetchScreen.tsx";

fetchScreen.it("settling waits for each document fetch to answer or be cancelled", [], function* ({ cancel, load, release, startsSettling, text }) {
	yield* load("first");
	yield* load("second");
	const settling = yield* startsSettling();

	yield* cancel();

	expect(yield* settling.state()).toBe("waiting");

	yield* release("second");
	yield* settling.finish;

	expect(yield* text()).toBe("second");
});
