import { apart } from "#apart.ts";
import { columnOf, type Told } from "#columnOf.ts";
import type { ReadColumn } from "#ReadColumn.ts";

function isColumn<M>(given: unknown): given is ReadColumn<M> {
	return typeof given === "object" && given !== null && "read" in given;
}

export function readColumns<M>(columnsOf: (column: never) => readonly unknown[]) {
	const column = new Proxy((name: string, valueIn: (row: object) => unknown, ...rest: Told<M>) => columnOf({ key: name, name, valueIn }, ...rest), {
		get:
			(_, field) =>
			(name: string, ...rest: Told<M>) =>
				columnOf({ joins: true, key: String(field), name, valueIn: (row) => Reflect.get(new Object(row), field) }, ...rest),
	});
	const given: readonly unknown[] = Reflect.apply(columnsOf, undefined, [column]);
	const columns = given.filter(isColumn<M>);
	const keys = apart(columns.map(({ key }) => key));
	return columns.map((each, place) => ({ ...each, key: keys[place] ?? each.key }));
}
