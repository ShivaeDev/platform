import { Order } from "effect";
import { casesAround } from "#ui/schema/casesAround.ts";
import type { Values } from "#ui/schema/Plan.ts";
import { withoutGone } from "#ui/schema/rowPaths.ts";
import { isRows, keyOf, rowsIn, withGone } from "#ui/schema/rows.ts";
import { itemsIn } from "#ui/schema/valuesIn.ts";
import { isInside } from "#ui/state/Drawn.ts";
import type { FormProps } from "#ui/state/FormProps.ts";
import type { FormState } from "#ui/state/form.ts";
import type { FormRules } from "#ui/state/formRules.ts";
import { typedOver } from "#ui/state/overtaken.ts";

interface Change {
	readonly also: Values;
	readonly at: number | null;
	readonly done?: boolean;
	readonly path: string;
	readonly value: unknown;
}

function changes(path: string, draft: unknown, field: string): boolean {
	return isRows(draft) && path !== field
		? isInside(field, path) && !rowsIn(draft).some((row) => isInside(field, `${path}.${keyOf(row)}`))
		: isInside(field, path) || isInside(path, field);
}

// What the server said against a field stands there until that field changes. A row keeps it while it stands, whatever happens to the others.
export function answered(refused: FormState["refused"], drafts: Values): FormState["refused"] {
	const field = refused?.field;
	return refused !== null && typeof field === "string" && Object.entries(drafts).some(([path, draft]) => changes(path, draft, field))
		? { ...refused, field: null }
		: refused;
}

function withBox(boxes: readonly unknown[], at: number, value: unknown) {
	return Array.from({ length: Math.max(boxes.length, at + 1) }, (_, index) => (index === at ? value : (boxes[index] ?? "")));
}

export function without(before: Values, filled: Values): Values {
	return Object.keys(filled).reduce((left, path) => withoutGone(left, path), before);
}

export function typed(rules: FormRules, state: FormState, props: FormProps, { also, at, done = true, path, value }: Change): FormState {
	const { drafts } = rules.reading(state, props);
	const now = { ...also, [path]: at === null ? value : withBox(itemsIn(drafts[path]), at, value) };
	const stays = withoutGone(without(state.typed, also), path, withGone(value));
	const next = { ...stays, ...casesAround(rules.plan, path, drafts), ...now };
	return {
		...state,
		byHand: [...new Set([...state.byHand.filter((hand) => !(hand in also)), path])].sort(Order.String),
		refused: answered(state.refused, now),
		told: null,
		typed: next,
		typedOver: typedOver(rules, { ...state, typed: next }, props),
		typing: !done && props.drawn.follows.size > 0,
	};
}
