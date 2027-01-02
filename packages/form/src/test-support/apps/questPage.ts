import { Effect, Schema } from "effect";
import { Button } from "@shivaedev/kit/Button.ts";
import { shows } from "#test/page/formStory.ts";
import { form } from "#ui/form.ts";

const Id = Schema.String.pipe(Schema.withConstructorDefault(Effect.sync(() => crypto.randomUUID())));
const Stages = Schema.NonEmptyArray(Schema.Struct({ id: Id, name: Schema.String.check(Schema.isNonEmpty()) }));
const Quest = Schema.Struct({ first: Schema.String, id: Schema.String, last: Schema.optional(Schema.String), stages: Stages });

// A quest whose first and last stage are two of its own.
export function questPage(row: Partial<typeof Quest.Type>) {
	return shows((server) => {
		const Form = form(server.saves(Quest), ({ first, last, stages }, { h, save, set }) => {
			const all = stages.value.map(({ id, name }) => [id, name] as const);
			return [
				stages("Stages", "Stage", (stage) => stage.name("Name")),
				first("First", all),
				last("Last", all),
				Button(h, "Start at the cave").on("click", set({ first: "cave" })),
				save("Save"),
			];
		});
		return (h) => Form(h, { id: "1", ...row });
	});
}
