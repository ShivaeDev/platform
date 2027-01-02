import { Schema } from "effect";
import { shows } from "#test/page/formStory.ts";
import { form } from "#ui/form.ts";

// Tables whose keys may be any text, alone and in each row of a list. The page shows the next record each time it moves on.
const Stock = Schema.Struct({
	id: Schema.String,
	needs: Schema.Record(Schema.String, Schema.Int),
});
export function stockPage(...turns: readonly [typeof Stock.Type, ...(typeof Stock.Type)[]]) {
	return shows((server) => {
		const Form = form(server.saves(Stock), (all, { save }) => [
			all.needs("Needs", "Item", (one) => [one.key("Which"), one.value("Amount")]),
			save("Save"),
		]);
		return (h, turn) => Form(h, turns[turn] ?? turns.at(-1) ?? turns[0]);
	});
}
const Houses = Schema.Struct({
	houses: Schema.Array(Schema.Struct({ costs: Schema.Record(Schema.String, Schema.Int), name: Schema.String })),
	id: Schema.String,
});
export function housesPage(...turns: readonly [typeof Houses.Type, ...(typeof Houses.Type)[]]) {
	return shows((server) => {
		const Form = form(server.saves(Houses), (all, { save }) => [
			all.houses("Houses", "House", (house) => [house.name("Name"), house.costs("Costs", "Cost", (one) => [one.key("Which"), one.value("Amount")])]),
			save("Save"),
		]);
		return (h, turn) => Form(h, turns[turn] ?? turns.at(-1) ?? turns[0]);
	});
}
