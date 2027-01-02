import { Schema } from "effect";
import { Cents } from "@shivaedev/money/cents.ts";
import { money } from "@shivaedev/money/money.ts";
import { shows } from "#test/page/formStory.ts";
import { form } from "#ui/form.ts";

const Member = Schema.Struct({
	fee: Cents.check(Schema.isBetween({ maximum: 50_000, minimum: 500 })),
	id: Schema.Number,
	name: Schema.String,
});

// Each turn of the page brings the next of these fees and, from the second on, the name that bob corrected.
export function adasFee(...fees: readonly number[]) {
	return shows((server) => {
		const Form = form(server.saves(Member), (x, { h, save }) => [
			x.name("Name"),
			x.fee("Fee", money("EUR", { locale: "en" })),
			h.p(`now ${x.fee.value} theirs ${x.fee.theirs}`),
			save("Save"),
		]);
		return (h, turn) => Form(h, { fee: Cents.make(fees[turn] ?? 0), id: 1, name: turn === 0 ? "Ada" : "Ada L." });
	});
}
