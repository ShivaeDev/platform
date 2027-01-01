import type { Common, DaysPlan, PickPlan, WholePlan } from "#ui/schema/Plan.ts";
import { isTyped, type Place, settle, type Walk } from "#ui/schema/walk.ts";

type Picked = Common & (DaysPlan | PickPlan | WholePlan);

function nothingPicked({ nullable, optional }: Common) {
	if (optional) {
		return;
	}
	return nullable ? null : false;
}

export function readPick(walk: Walk, plan: Picked, { from, path }: Place): unknown {
	const typedHere = isTyped(walk, path, plan);
	const value = typedHere ? walk.typed[path] : from;
	walk.drafts[path] = value;
	if (value === null && plan.optional && !plan.nullable) {
		return;
	}
	if (value === undefined && (plan.kind === "flag" || plan.optional || plan.nullable)) {
		return nothingPicked(plan);
	}
	return typedHere || from === undefined ? settle(walk, path, plan.read(value)) : from;
}

export function readMany(walk: Walk, plan: Picked, { from, path }: Place): unknown {
	const none = plan.nullable ? null : [];
	const value = isTyped(walk, path, plan) ? walk.typed[path] : (from ?? none);
	walk.drafts[path] = value;
	return settle(walk, path, plan.read(value));
}
