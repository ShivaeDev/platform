import type { Plan, TextPlan } from "#ui/schema/Plan.ts";

export type Kind = "day" | "moment" | "number" | "other" | "text" | "time";

export function kindOfText({ attrs }: TextPlan): Kind {
	if (attrs.inputmode !== undefined) {
		return "number";
	}
	if (attrs.type === "date") {
		return "day";
	}
	return attrs.type === "time" ? "time" : "text";
}

export function kindOf(plan: Plan): Kind {
	switch (plan.kind) {
		case "text":
			return kindOfText(plan);
		case "list":
			return kindOfText(plan.item);
		case "moment":
			return "moment";
		default:
			return "other";
	}
}
