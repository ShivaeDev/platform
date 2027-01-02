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
	// Letters are coming, so what follows them is not told yet.
	typing: Schema.Boolean,
});
export type FormState = typeof FormState.Type;

export function emptyState(start: FormState["start"]): FormState {
	return {
		asked: [],
		before: false,
		byHand: [],
		fresh: [],
		lastSaved: {},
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
		typing: false,
	};
}

// Whether the form may say already what is wrong there.
export function judges({ asked, fresh, submitted }: FormState, path: string): boolean {
	return asked.includes(path) || (submitted && !fresh.some((row) => isInside(path, row)));
}

export function refusedAgain({ told }: FormState) {
	return { again: told?.again === false, id: "", what: "refused" } as const;
}
