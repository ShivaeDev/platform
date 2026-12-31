import type { Group, Plan, Values } from "#ui/schema/Plan.ts";

const NAMES_ANOTHER = /Id$/u;

function isDay(plan: Plan) {
	return plan.kind === "text" && plan.attrs.type === "date";
}

// A record is its own id, else the ids of what it belongs to, else its day, as in a journal.
export function recordOf(group: Group, row: Values): string {
	const given = group.filter(([name]) => row[name] !== undefined);
	const ways = [given.filter(([name]) => name === "id"), given.filter(([name]) => NAMES_ANOTHER.test(name)), given.filter(([, plan]) => isDay(plan))];
	const named = ways.find((way) => way.length > 0) ?? [];
	return named.length === 0 ? "" : JSON.stringify(named.map(([name]) => [name, row[name]]));
}
