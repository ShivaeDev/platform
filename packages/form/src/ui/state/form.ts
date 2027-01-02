import { Schema } from "effect";
import { TypedOver } from "#ui/drafts/stored.ts";
import { Values } from "#ui/schema/Plan.ts";

const Paths = Schema.Array(Schema.String);

export const Told = Schema.Struct({ again: Schema.Boolean, id: Schema.String, what: Schema.Literals(["left", "refused", "saved"]) });
export const Refusal = Schema.Struct({ field: Schema.NullOr(Schema.String), message: Schema.String });

export const FormState = Schema.Struct({
	asked: Paths,
	before: Schema.Boolean,
	byHand: Paths,
	lastSaved: Values,
	opened: Schema.Boolean,
	refused: Schema.NullOr(Refusal),
	savesNext: Schema.Boolean,
	seen: Paths,
	sent: Schema.NullOr(Schema.Struct({ before: Values, input: Values, newer: Schema.Boolean, typed: Values })),
	start: Values,
	submitted: Schema.Boolean,
	told: Schema.NullOr(Told),
	typed: Values,
	typedOver: TypedOver,
});
export type FormState = typeof FormState.Type;

export function emptyState(start: FormState["start"]): FormState {
	return {
		asked: [],
		before: false,
		byHand: [],
		lastSaved: {},
		opened: false,
		refused: null,
		savesNext: false,
		seen: [],
		sent: null,
		start,
		submitted: false,
		told: null,
		typed: {},
		typedOver: {},
	};
}

export function refusedAgain({ told }: FormState) {
	return { again: told?.again === false, id: "", what: "refused" } as const;
}
