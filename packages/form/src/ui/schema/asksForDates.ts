import type { Group } from "#ui/schema/Plan.ts";
import { hasPicker } from "#ui/schema/textPlan.ts";

export function asksForDates(group: Group): boolean {
	return group.some(([, plan]) => {
		switch (plan.kind) {
			case "moment":
				return true;
			case "text":
				return hasPicker(plan.attrs);
			case "group":
				return asksForDates(plan.fields);
			case "cases":
				return [...plan.cases.values()].some(asksForDates);
			default:
				return false;
		}
	});
}
