import { Option } from "effect";
import { isSensitiveKey } from "@shivaedev/errors/sensitive.ts";
import { keptRows } from "#ui/drafts/keptRows.ts";
import { keptStart } from "#ui/drafts/keptStart.ts";
import { asItIs, asJson, asMoment, isString, type Kept } from "#ui/drafts/turns.ts";
import { rowPlan } from "#ui/schema/entryRows.ts";
import { holdsSecret } from "#ui/schema/holdsSecret.ts";
import type { CasesPlan, Common, Group, Plan, Values } from "#ui/schema/Plan.ts";
import { isRows } from "#ui/schema/rows.ts";
import { isInside } from "#ui/state/Drawn.ts";

function keptAs(plan: Plan): readonly Kept[] {
	if (holdsSecret(plan)) {
		return [];
	}
	switch (plan.kind) {
		case "text":
			return [asItIs(isString)];
		case "list":
			return [asItIs((value) => Array.isArray(value) && value.every(isString))];
		case "days":
			return [asItIs((value) => (value === null ? plan.nullable || plan.optional : plan.isSpan(value)))];
		case "choice":
		case "flag":
		case "many":
		case "own":
			return [asJson(plan.ast)];
		case "rows":
			return [keptRows(plan)];
		case "moment":
			return [asMoment(asJson(plan.ast))];
		default:
			return [];
	}
}

function isCase({ cases, nullable, optional }: CasesPlan & Common, tag: unknown): boolean {
	return tag === null ? nullable || optional : tag === false || ((isString(tag) || tag === true) && cases.has(String(tag)));
}

function keptIn(plan: Plan, at: string, path: string, values: Values): readonly Kept[] {
	switch (plan.kind) {
		case "group":
			return keptAt(plan.fields, path, values, `${at}.`);
		case "rows": {
			const [key = ""] = path.slice(at.length + 1).split(".");
			return keptIn(rowPlan(plan, key), `${at}.${key}`, path, values);
		}
		case "cases": {
			const tagAt = `${at}.${plan.tag}`;
			if (path === tagAt) {
				return [asItIs((tag) => isCase(plan, tag))];
			}
			const chosen = plan.cases.get(String(values[tagAt]));
			return (chosen ? [chosen] : [...plan.cases.values()]).flatMap((fields) => keptAt(fields, path, values, `${at}.`));
		}
		default:
			return [];
	}
}

// How the text of a field is kept on the device, and nothing where it must not be: a password, or a field with the name of one.
function keptAt(group: Group, path: string, values: Values, prefix = ""): readonly Kept[] {
	return group.flatMap(([name, plan]): readonly Kept[] => {
		const at = prefix + name;
		if (isSensitiveKey(name) || !isInside(path, at)) {
			return [];
		}
		return path === at ? keptAs(plan) : keptIn(plan, at, path, values);
	});
}

function turned(group: Group, values: Values, way: keyof Kept): Values {
	const kept = Object.fromEntries(
		Object.entries(values).flatMap(([path, value]) => {
			const found = keptAt(group, path, values).flatMap((each) => Option.toArray(each[way](value)));
			return found.length === 0 ? [] : [[path, found[0]]];
		}),
	);
	// Text whose row is not kept would stand in the next row that somebody adds.
	const lost = Object.keys(values).filter((path) => isRows(values[path]) && !(path in kept));
	return Object.fromEntries(Object.entries(kept).filter(([path]) => !lost.some((list) => isInside(path, list))));
}

export function toKept(group: Group, values: Values): Values {
	return turned(group, values, "to");
}

export function fromKept(group: Group, values: Values): Values {
	return turned(group, values, "from");
}

export function startKept(fields: Group, start: Values, way: keyof Kept): Values {
	return keptStart({ fields, kind: "group", nullable: false, optional: false, start: undefined }, way, start);
}
