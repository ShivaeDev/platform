import { expect } from "vitest";
import { EVERY_HAND, everyWay, wrongForms } from "#test/apps/everyWay.ts";
import { forms } from "#test/page/formStory.ts";

forms.it(
	"whatever the view places by hand, before or after the rest, each field stands once, and what the page gives stands nowhere",
	[everyWay],
	function* ({ settle }) {
		yield* settle();
		expect(wrongForms()).toStrictEqual({ drawn: EVERY_HAND, wrong: [] });
	},
);
