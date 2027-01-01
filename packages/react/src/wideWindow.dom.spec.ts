import { expect } from "vitest";
import { openPage } from "#test/wide/openPage.tsx";

openPage.it("a page made for the phone takes its other shape once the person sits at a computer", [], function* ({ atComputer, text }) {
	expect(text()).toBe("The menu opens with a tap.");

	yield* atComputer();

	expect(text()).toBe("The menu stands at the left.");
});
