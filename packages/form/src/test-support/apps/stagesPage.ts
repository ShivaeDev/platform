import { Schema } from "effect";
import { shows } from "#test/page/formStory.ts";
import { form } from "#ui/form.ts";

const Text = Schema.Trim.check(Schema.isNonEmpty({ message: "Write something" }));
const Plan = Schema.Struct({
	first: Schema.String,
	id: Schema.String,
	stages: Schema.Array(Schema.Struct({ key: Text, label: Schema.optional(Text) })),
});
// The stages of a plan, and the one of them that it starts at.
export function stagesPage(row: typeof Plan.Type) {
	return shows((server) => {
		const Form = form(server.saves(Plan), (plan, { save }) => [
			plan.stages("Stages", "Stage", (stage) => [stage.key("Key"), stage.label("Label")]),
			plan.first(
				"Starts at",
				plan.stages.value.map(({ key, label = key }) => [key, label]),
			),
			save("Save"),
		]);
		return (h) => Form(h, row);
	});
}
