import { Schema } from "effect";
import { shows } from "#test/page/formStory.ts";
import { form } from "#ui/form.ts";

const Shop = Schema.Struct({
	hours: Schema.Array(
		Schema.Struct({ closes: Schema.Int, opens: Schema.Int }).check(
			Schema.makeFilter(({ closes, opens }) => closes > opens || "Closes before it opens"),
		),
	),
	id: Schema.String,
});
export function shopHours({ itself = false } = {}) {
	return shows((server) => {
		const Form = form(server.saves(Shop), (fields, { autosave, save }) => [
			fields.hours("Opening hours", "Opening", (each) => [each.opens("Opens at"), each.closes("Closes at")]),
			itself ? autosave() : save("Save"),
		]);
		return (h) =>
			Form(h, {
				hours: [
					{ closes: 12, opens: 8 },
					{ closes: 18, opens: 14 },
					{ closes: 23, opens: 20 },
				],
				id: "1",
			});
	});
}
