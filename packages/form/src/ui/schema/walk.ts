import { Redacted } from "effect";
import { isInstant } from "#ui/schema/moment.ts";
import type { Common, Plan, Read, Values } from "#ui/schema/Plan.ts";

export interface Walk {
	readonly defaults: Values;
	readonly drafts: Record<string, unknown>;
	readonly entries: ReadonlyMap<string, readonly unknown[]>;
	readonly isPart: boolean;
	readonly stood: Values;
	readonly typed: Values;
	readonly wrong: Record<string, string>;
}

// `home` is where the field's default stands, which inside a case is another place than its path.
export interface Place {
	readonly from: unknown;
	readonly home: string;
	readonly path: string;
}

function fits(plan: Plan, draft: unknown): boolean {
	switch (plan.kind) {
		case "text":
			return typeof draft === "string";
		case "secret":
			return Redacted.isRedacted(draft);
		case "list":
			return Array.isArray(draft) && draft.every((each) => typeof each === "string");
		case "rows":
			return (draft === null && plan.nullable) || Array.isArray(draft);
		case "many":
			return Array.isArray(draft);
		case "days":
			return draft === null || plan.isSpan(draft);
		case "flag":
			return draft === null || typeof draft === "boolean";
		case "moment":
			return draft === null || isInstant(draft) || (typeof draft === "object" && "zone" in draft);
		case "choice":
			return draft === null || "value" in plan.read(draft);
		default:
			return true;
	}
}

export function isTyped({ typed }: Walk, path: string, plan: Plan): boolean {
	return path in typed && (typed[path] === undefined || fits(plan, typed[path]));
}

// Where nothing was before, nothing is left again, so that a field that may be left out is not sent as an emptied one.
export function nothingIn({ nullable, optional }: Common, from: unknown): null | undefined {
	return nullable && !(optional && from === undefined) ? null : undefined;
}

export function settle({ wrong }: Walk, path: string, result: ReturnType<Read>): unknown {
	if ("wrong" in result) {
		wrong[path] = result.wrong;
		return;
	}
	return result.value;
}
