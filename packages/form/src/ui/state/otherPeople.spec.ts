import { expect } from "vitest";
import { moments } from "#test/moments/moments.ts";

moments.it("two people who write in one table each keep their keys, and only one that both wrote is asked about", [], function* ({ twoWrite }) {
	expect(yield* twoWrite()).toBeUndefined();
});
