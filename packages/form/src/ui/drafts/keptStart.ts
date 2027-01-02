import { Option } from "effect";
import { isSensitiveKey } from "@shivaedev/errors/sensitive.ts";
import { held } from "#ui/drafts/held.ts";
import type { Kept } from "#ui/drafts/turns.ts";
import { holdsSecret } from "#ui/schema/holdsSecret.ts";
import type { Group, Plan, Values } from "#ui/schema/Plan.ts";

function fieldsIn(plan: Plan, tag = ""): Group | undefined {
	return plan.kind === "cases" ? plan.cases.get(tag) : groupIn(plan);
}

function groupIn(plan: Plan): Group | undefined {
	return plan.kind === "group" ? plan.fields : undefined;
}

// Defaults stand under the case or the row that they belong to, such as `lines[+1].id`.
function plansAt(plan: Plan, home: string): readonly Plan[] {
	const { inside, name, rest = "" } = /^(?:\[(?<inside>[^\]]*)\])?\.?(?<name>[^.[]*)(?<rest>.*)$/su.exec(home)?.groups ?? {};
	if (home === "") {
		return [plan];
	}
	if (plan.kind === "rows") {
		return plansAt(plan.row, home.slice(home.indexOf("]") + 1));
	}
	return (fieldsIn(plan, inside) ?? []).filter(([field]) => field === name && !isSensitiveKey(field)).flatMap(([, found]) => plansAt(found, rest));
}

export function keptStart(plan: Plan, way: keyof Kept, start: Values): Values {
	return Object.fromEntries(
		Object.entries(start).flatMap(([home, value]) =>
			plansAt(plan, home)
				.filter((found) => !holdsSecret(found))
				.flatMap((found) => Option.toArray(held(found, way, value)))
				.map((kept) => [home, kept]),
		),
	);
}
