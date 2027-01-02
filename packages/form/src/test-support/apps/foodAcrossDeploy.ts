import { Effect, Schema } from "effect";
import { shows } from "#test/page/formStory.ts";
import { form } from "#ui/form.ts";

const Portion = { grams: Schema.Int, label: Schema.String.check(Schema.isNonEmpty()) };
const unit = Schema.String.pipe(Schema.withConstructorDefault(Effect.succeed("g")));

// The page before and after a deploy that gave every portion a unit, which the form does not ask for.
export const foodAcrossDeploy = shows((server) => {
	const pages = [Schema.Struct(Portion), Schema.Struct({ ...Portion, note: Schema.NullOr(Schema.String), unit })].map((portion) => {
		const Food = Schema.Struct({ id: Schema.String, portions: Schema.Array(portion) });
		return form(server.saves(Food), (food, { save }) => [
			food.portions("Portions", "Portion", (each) => [each.label("Called"), each.grams("Amount")]),
			save("Save"),
		]);
	});
	return (h, turn) => pages[turn]?.(h, { id: "1", portions: [{ grams: 40, label: "Bowl", note: null, unit: "g" }] }) ?? h.p("No page");
});
