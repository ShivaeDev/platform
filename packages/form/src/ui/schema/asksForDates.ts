import type { Group, Plan } from "#ui/schema/Plan.ts";
import { hasPicker } from "#ui/schema/textPlan.ts";

function asksForDate(plan: Plan): boolean {
	switch (plan.kind) {
		case "moment":
			return true;
		case "text":
			return hasPicker(plan.attrs);
		case "group":
			return asksForDates(plan.fields);
		case "cases":
			return [...plan.cases.values()].some(asksForDates);
		case "rows":
			return asksForDate(plan.row);
		default:
			return false;
	}
}

export function asksForDates(group: Group): boolean {
	return group.some(([, plan]) => asksForDate(plan));
}
