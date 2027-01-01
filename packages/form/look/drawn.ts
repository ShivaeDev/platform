import { Effect, Schema } from "effect";
import { Day, Days } from "@shivaedev/identity/day.ts";
import { Card } from "@shivaedev/kit/Card.ts";
import { openFormPage } from "#test/page/openForm.ts";
import { form } from "#ui/form.ts";

const reserve = { name: "tools.reserve", payload: Schema.Struct({ days: Days, toolId: Schema.Number }), run: () => Effect.void };
const taken = [
	Days.make({ from: Day.make("2027-01-18"), to: Day.make("2027-01-20") }),
	Days.make({ from: Day.make("2027-01-28"), to: Day.make("2027-02-03") }),
];
const Reserve = form(reserve, (loan, { save }) => [loan.days("When do you need it?", { taken, today: Day.make("2027-01-11") }), save("Reserve")]);

openFormPage((h) => h.main(Card(h, "Reserve the drill").children(Reserve(h, { toolId: 1 }))), undefined).pipe(
	Effect.andThen(Effect.never),
	Effect.scoped,
	Effect.runFork,
);
