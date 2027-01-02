import { Option } from "effect";
import { defaultsAt } from "#adapters/defaultsOf.ts";
import { held } from "#ui/drafts/held.ts";
import { keptStart } from "#ui/drafts/keptStart.ts";
import type { Kept } from "#ui/drafts/turns.ts";
import { caseIn } from "#ui/schema/caseIn.ts";
import type { Group, Plan, RowsPlan, Values } from "#ui/schema/Plan.ts";
import { isRows, type RowDraft } from "#ui/schema/rows.ts";
import { valuesIn } from "#ui/schema/valuesIn.ts";

function fieldsOf(plan: Plan, value: Values): Group {
	if (plan.kind === "group") {
		return plan.fields;
	}
	return plan.kind === "cases" ? (plan.cases.get(String(caseIn(plan, value))) ?? []) : [];
}

// A newer version of the app may ask for more than a kept row holds. Its defaults are then right for that row too.
function withDefaults(plan: Plan, from: unknown): unknown {
	const values = valuesIn(from);
	const more = values && fieldsOf(plan, values).filter(([name, { optional, start }]) => start !== undefined && !optional && !(name in values));
	return more === undefined ? from : { ...values, ...Object.fromEntries(more.map(([name, field]) => [name, defaultsAt(field, name)[name]])) };
}

// Each row with what it held before, so that what was typed into it finds it again.
export function keptRows({ row }: RowsPlan): Kept {
	function written(one: RowDraft) {
		return Option.map(held(row, "to", one.from), (from) => ({
			...one,
			...(from !== undefined && { from }),
			...(one.start !== undefined && { start: keptStart(row, "to", one.start) }),
		}));
	}
	function found(one: RowDraft) {
		return Option.map(held(row, "from", one.from), (from) => ({
			...one,
			...(from !== undefined && { from: withDefaults(row, from) }),
			...(one.start !== undefined && { start: { ...defaultsAt(row, ""), ...keptStart(row, "from", one.start) } }),
		}));
	}
	return {
		from: (value) => (isRows(value) ? Option.all(value.map(found)) : Option.none()),
		to: (value) => (isRows(value) ? Option.all(value.map(written)) : Option.none()),
	};
}
