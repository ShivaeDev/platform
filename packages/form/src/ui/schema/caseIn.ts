import type { CasesPlan, Common } from "#ui/schema/Plan.ts";
import { valuesIn } from "#ui/schema/valuesIn.ts";

// A group of fields that may be missing is one case, and a box says whether it is there.
export const THERE = "~there";

export function caseIn({ optional, tag }: CasesPlan & Common, value: unknown): unknown {
	if (tag === THERE) {
		return valuesIn(value) !== undefined;
	}
	return value === null || (value === undefined && optional) ? null : valuesIn(value)?.[tag];
}
