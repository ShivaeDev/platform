import { Redacted } from "effect";
import type { Common, TextPlan } from "#ui/schema/Plan.ts";
import { isTyped, type Place, settle, type Walk } from "#ui/schema/walk.ts";

function draftOf({ kind }: TextPlan, given: unknown) {
	if (kind === "secret") {
		return Redacted.isRedacted(given) ? given : Redacted.make("");
	}
	return String(given ?? "");
}

function isBlank(draft: unknown): boolean {
	return String(Redacted.isRedacted(draft) ? Redacted.value(draft) : draft).trim() === "";
}

function blankOf(walk: Walk, plan: Common & TextPlan, path: string): unknown {
	if (plan.nullable) {
		return null;
	}
	const result = plan.kind === "secret" ? { wrong: "Required" } : plan.read(walk.drafts[path]);
	return plan.optional && "wrong" in result ? undefined : settle(walk, path, result);
}

export function readText(walk: Walk, plan: Common & TextPlan, { from, path }: Place): unknown {
	const typedHere = isTyped(walk, path, plan);
	const draft = draftOf(plan, typedHere ? walk.typed[path] : from);
	walk.drafts[path] = draft;
	if (typedHere ? walk.typed[path] === undefined : from !== undefined || plan.optional) {
		return typedHere ? undefined : from;
	}
	return isBlank(draft) ? blankOf(walk, plan, path) : settle(walk, path, plan.read(draft));
}
