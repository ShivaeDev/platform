import { Schema } from "effect";

const Values = Schema.Record(Schema.String, Schema.Unknown);
const Paths = Schema.Array(Schema.String);

export const Told = Schema.Struct({ again: Schema.Boolean, id: Schema.String, what: Schema.Literals(["left", "refused", "saved"]) });
export const Refusal = Schema.Struct({ field: Schema.NullOr(Schema.String), message: Schema.String });

export const FormState = Schema.Struct({
	again: Schema.Boolean,
	asked: Paths,
	before: Schema.Boolean,
	byHand: Paths,
	kept: Values,
	opened: Schema.Boolean,
	refused: Schema.NullOr(Refusal),
	saved: Schema.NullOr(Schema.Unknown),
	sent: Schema.NullOr(Schema.Struct({ input: Values, newer: Schema.Boolean, typed: Values })),
	start: Values,
	submitted: Schema.Boolean,
	told: Schema.NullOr(Told),
	typed: Values,
});
export type FormState = typeof FormState.Type;

export function emptyState(start: FormState["start"]): FormState {
	return {
		again: false,
		asked: [],
		before: false,
		byHand: [],
		kept: {},
		opened: false,
		refused: null,
		saved: null,
		sent: null,
		start,
		submitted: false,
		told: null,
		typed: {},
	};
}

export function refusedAgain({ told }: FormState) {
	return { again: told?.again === false, id: "", what: "refused" } as const;
}
