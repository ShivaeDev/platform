import type { Common, Group, Plan } from "#ui/schema/Plan.ts";

// The same names as in the type `Drawn`, which says for the compiler what this file says for the page. `drawnAsSaid.dom.spec.ts` holds them together.
const PAGES_OWN = /^(?:id|version|deleted)$/u;
const POINTS_ELSEWHERE = /Ids?$/u;
const SECRET = /password|passphrase|secret|token/iu;
const DAY = "@shivaedev/identity/Day";

type IsPicked = (plan: Plan) => boolean;

// A brand says that a text is no text like others: it names a record, whatever its field is called. A choice has a control of its own.
function pointsElsewhere(name: string, { brand, kind }: Plan): boolean {
	return (kind === "text" || kind === "list") && (brand === undefined ? POINTS_ELSEWHERE.test(name) || SECRET.test(name) : brand !== DAY);
}

function isAsked({ kind, optional, start }: Plan): boolean {
	return !optional && kind !== "constant" && start === undefined;
}

function isWhole(group: Group, isPicked: IsPicked): boolean {
	return group.every(([name, plan]) =>
		plan.kind === "group" ? isWhole(plan.fields, isPicked) : !isAsked(plan) || drawsItself(name, plan, isPicked),
	);
}

export function drawsItself(name: string, plan: Common & Plan, isPicked: IsPicked): boolean {
	if (plan.kind === "group") {
		return plan.fields.some(([inside, each]) => drawsItself(inside, each, isPicked));
	}
	if (plan.byControl !== undefined || PAGES_OWN.test(name) || (pointsElsewhere(name, plan) && !isPicked(plan))) {
		return false;
	}
	switch (plan.kind) {
		case "rows":
			return plan.row.kind === "group" ? isWhole(plan.row.fields, isPicked) : drawsItself("", plan.row, isPicked);
		case "cases":
			return [...plan.cases.values()].every((group) => isWhole(group, isPicked));
		case "list":
			return plan.item.kind === "text";
		case "many":
			return plan.choices.length > 0;
		case "choice":
		case "flag":
		case "text":
			return true;
		default:
			return false;
	}
}
