import { Effect, Schema } from "effect";
import { formStories } from "#test/formStories.ts";
import { RequiredNumber } from "#test/RequiredNumber.ts";

const Food = Schema.Struct({
	energy: Schema.Struct({ expected: RequiredNumber, high: RequiredNumber, low: RequiredNumber }),
});

export const groupedForm = formStories(() => Food, {
	config: () => ({ initialValues: { energy: { expected: "20", high: "30", low: "10" } }, onSubmit: Effect.succeed }),
	support: () => undefined,
	verbs: ({ current }, tell) => ({
		enterLow: (value: string) =>
			Effect.sync(() => {
				tell(`enter ${JSON.stringify(value)} into energy.low`);
				current().changeAt(["energy", "low"], value);
			}),
		low: () => Effect.sync(() => current().fieldAt(["energy", "low"]).value),
	}),
});
