import { instantOf, isInstant, typedMoment } from "#ui/schema/moment.ts";
import type { Common, MomentPlan } from "#ui/schema/Plan.ts";
import { isTyped, type Place, settle, type Walk } from "#ui/schema/walk.ts";

export function readMoment(walk: Walk, plan: Common & MomentPlan, { from, path }: Place): unknown {
	const typedHere = isTyped(walk, path, plan);
	const draft = typedHere ? walk.typed[path] : from;
	walk.drafts[path] = draft;
	if (!typedHere && draft !== undefined) {
		return from;
	}
	if (isInstant(draft)) {
		return settle(walk, path, plan.read(draft));
	}
	const typed = typedMoment(draft, "UTC");
	if (typed.date === "" && typed.time === "" && (plan.optional || plan.nullable)) {
		return plan.nullable ? null : undefined;
	}
	const at = instantOf(typed, plan.utc);
	return settle(walk, path, "wrong" in at ? at : plan.read(at.value));
}
