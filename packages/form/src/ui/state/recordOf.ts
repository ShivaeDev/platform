import type { Group, Plan, Values } from "#ui/schema/Plan.ts";

const NAMES_ANOTHER = /Id$/u;

export function isDay(plan: Plan) {
	return plan.kind === "text" && (plan.attrs.type === "date" || plan.attrs.type === "month");
}

// A record is its own id, else what it belongs to and its day or month, such as the answer of a week to a question. An id that may be missing, such as the
// one of a photo, counts only where nothing else tells the record.
export function recordOf(group: Group, row: Values): string {
	// One that a save may leave out or empty, such as a photo, is part of the record and names none.
	const given = group.filter(([name, { nullable, optional }]) => row[name] !== undefined && !(nullable && optional));
	const certain = given.filter(([, { nullable, optional }]) => !(nullable || optional));
	const ways = [
		given.filter(([name]) => name === "id"),
		certain.filter(([name, plan]) => NAMES_ANOTHER.test(name) || isDay(plan)),
		given.filter(([name]) => NAMES_ANOTHER.test(name)),
		given.filter(([, plan]) => isDay(plan)),
	];
	const named = ways.find((way) => way.length > 0) ?? [];
	return named.length === 0 ? "" : JSON.stringify(named.map(([name]) => [name, row[name]]));
}
