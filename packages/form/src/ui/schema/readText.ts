import { Redacted } from "effect";
import type { Common, TextPlan } from "#ui/schema/Plan.ts";
import { isTyped, type Place, settle, type Walk } from "#ui/schema/walk.ts";

function draftOf({ kind, write }: TextPlan, given: unknown) {
	if (kind === "secret") {
		return Redacted.isRedacted(given) ? given : Redacted.make("");
	}
	return write(given);
}

function isBlank(draft: unknown): boolean {
	return String(Redacted.isRedacted(draft) ? Redacted.value(draft) : draft).trim() === "";
}

function blankOf(walk: Walk, plan: Common & TextPlan, path: string): unknown {
	if (plan.nullable) {
		return null;
	}
	const read = plan.read(plan.kind === "secret" ? Redacted.make("") : walk.drafts[path]);
	// A secret of spaces alone counts as blank, also where its schema would take it.
	const result = plan.kind === "secret" && !("wrong" in read) ? { wrong: "Required" } : read;
	return plan.optional && "wrong" in result ? undefined : settle(walk, path, result);
}

// An amount that came in is read again, so that a limit it breaks is named as an amount and not in cents.
export function readText(walk: Walk, plan: Common & TextPlan, { from, path }: Place): unknown {
	const typedHere = isTyped(walk, path, plan);
	const draft = draftOf(plan, typedHere ? walk.typed[path] : from);
	walk.drafts[path] = draft;
	if (typedHere && walk.typed[path] === undefined) {
		return;
	}
	const isAmount = from !== undefined && plan.asText !== undefined;
	if (!(typedHere || isAmount) && (from !== undefined || plan.optional)) {
		return from;
	}
	return isBlank(draft) ? blankOf(walk, plan, path) : settle(walk, path, plan.read(draft));
}
