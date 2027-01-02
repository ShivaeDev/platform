import { Schema } from "effect";
import { TypedOver } from "#ui/drafts/stored.ts";
import { Values } from "#ui/schema/Plan.ts";
import { isInside } from "#ui/state/Drawn.ts";

const Paths = Schema.Array(Schema.String);

export const Told = Schema.Struct({ again: Schema.Boolean, id: Schema.String, what: Schema.Literals(["added", "left", "refused", "saved"]) });
export const Refusal = Schema.Struct({ field: Schema.NullOr(Schema.String), message: Schema.String });

export const FormState = Schema.Struct({
	asked: Paths,
	before: Schema.Boolean,
	byHand: Paths,
	fresh: Paths,
	lastSaved: Values,
	// The record as it was when the form began to only show.
	locked: Schema.NullOr(Values),
	opened: Schema.Boolean,
	refused: Schema.NullOr(Refusal),
	savesNext: Schema.Boolean,
	seen: Paths,
	sent: Schema.NullOr(Schema.Struct({ before: Values, input: Values, newer: Schema.Boolean, typed: Values })),
	start: Values,
	stood: Values,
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
		fresh: [],
		lastSaved: {},
		locked: null,
		opened: false,
		refused: null,
		savesNext: false,
		seen: [],
		sent: null,
		start,
		stood: {},
		submitted: false,
		told: null,
		typed: {},
		typedOver: {},
	};
}

// A form that only shows is one that nobody has touched. What somebody did here before waits until it may be changed again. The page may show another
// version of the same record, such as the published one, so what was just saved doesn't stand over it.
export function onlyShown({ start }: FormState): FormState {
	return emptyState(start);
}

export function judges({ asked, fresh, submitted }: FormState, path: string): boolean {
	return asked.includes(path) || (submitted && !fresh.some((row) => isInside(path, row)));
}

export function refusedAgain({ told }: FormState) {
	return { again: told?.again === false, id: "", what: "refused" } as const;
}
