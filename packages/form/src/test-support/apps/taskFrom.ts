import { Schema } from "effect";
import { shows } from "#test/page/formStory.ts";
import { form } from "#ui/form.ts";

const Task = Schema.Struct({ id: Schema.Number, kind: Schema.Literals(["plain", "other"]), why: Schema.NullOr(Schema.String) });
type Task = typeof Task.Type;

// It asks why only for the other kind. Each time the page moves on, it hands the form the next of `rows`.
export function taskFrom(...rows: readonly [Task, ...Task[]]) {
	return shows((server) => {
		const Form = form(server.saves(Task), (row, { save }) => [
			row.kind("Kind", { other: "Other", plain: "Plain" }),
			row.kind.value === "other" && row.why("Why"),
			save("Save"),
		]);
		return (h, turn) => Form(h, rows[turn] ?? rows[0]);
	});
}
