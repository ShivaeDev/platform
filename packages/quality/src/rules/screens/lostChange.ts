import { defineRule } from "#rule.ts";
import { packageFindings } from "#rules/packageFindings.ts";

export const lostChange = defineRule({
	check: (inputs) => packageFindings(inputs, "screens/lost-change"),
	description:
		"On Effect UI a handler gives back what should happen. A set, a goTo, an event or a message that stands alone as a statement changes nothing, and the compiler says nothing.\n\nA handler that calls a function without an answer, such as pause(), is accepted, and so is one that gives back nothing where nothing should happen.",
	id: "screens/lost-change",
	needs: "type-checker",
	registrable: false,
});
