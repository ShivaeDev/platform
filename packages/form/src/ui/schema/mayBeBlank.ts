import type { Plan } from "#ui/schema/Plan.ts";

export function mayBeBlank(plan: Plan): boolean {
	return "attrs" in plan ? !("aria-required" in plan.attrs) : plan.kind !== "flag" && (plan.nullable || plan.optional);
}
