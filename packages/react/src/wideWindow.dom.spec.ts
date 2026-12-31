import { expect } from "vitest";
import { COMPUTER } from "@shivaedev/client/computer.ts";
import { openPage } from "#test/wide/openPage.tsx";

openPage.it(
	"a page made for the phone takes its other shape once the person sits at a computer, which is where its `computer:` classes apply",
	[],
	function* ({ atComputer, classVariants, text }) {
		expect(text()).toBe("The menu opens with a tap.");

		yield* atComputer();

		expect(text()).toBe("The menu stands at the left.");
		expect(yield* classVariants()).toContain(`@custom-variant computer (@media ${COMPUTER});`);
	},
);
