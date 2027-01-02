import { defaultsAt } from "#adapters/defaultsOf.ts";
import { caseIn } from "#ui/schema/caseIn.ts";
import { inCase } from "#ui/schema/inCase.ts";
import type { Common, RowsPlan, Values } from "#ui/schema/Plan.ts";
import { listAt } from "#ui/schema/plansTo.ts";
import { isNew, isRows, keyOf, type RowDraft, rowsIn, withGone, withNewRow } from "#ui/schema/rows.ts";
import { typedField } from "#ui/schema/typedAs.ts";
import { itemsIn, valuesIn } from "#ui/schema/valuesIn.ts";

interface Added {
	readonly ids: ReadonlyMap<unknown, unknown>;
	readonly rows: readonly RowDraft[];
	readonly typed: Values;
}

// What is added is a new record with an id of its own, also as a copy and in a list inside it. What pointed at one of them still does.
function pointing(ids: Added["ids"], typed: Values): Values {
	function now(draft: unknown): unknown {
		return isRows(draft) || !Array.isArray(draft) ? (ids.get(draft) ?? draft) : itemsIn(draft).map(now);
	}
	return ids.size === 0 ? typed : Object.fromEntries(Object.entries(typed).map(([path, draft]) => [path, now(draft)]));
}

function withRow(plan: Common & RowsPlan, path: string, { ids, rows, typed }: Added, given: unknown): Added {
	const value = Object.fromEntries(Object.entries(valuesIn(given) ?? {}).filter(([, each]) => each !== undefined));
	const start = defaultsAt(plan.row, "");
	const more = withNewRow(rows, start);
	const at = `${path}.${more.slice(-1).map(keyOf).join("")}`;
	const id = start[plan.row.kind === "cases" ? `${inCase("", String(caseIn(plan.row, value)))}id` : ".id"];
	const written = Object.fromEntries(typedField(at, plan.row, value).filter(([field]) => !(id !== undefined && field === `${at}.id`)));
	const lists: Added[] = [];
	const inside = Object.entries(written).map(([field, draft]): Values => {
		const list = isRows(draft) ? listAt([[at, plan.row]], field, written) : undefined;
		if (list === undefined) {
			return { [field]: draft };
		}
		const lines = withRows(
			list,
			field,
			[],
			rowsIn(draft).map(({ from }) => from),
		);
		lists.push(lines);
		return { ...lines.typed, [field]: lines.rows };
	});
	const own = new Map([
		...lists.flatMap((lines) => [...lines.ids]),
		...(id === undefined || value.id === undefined ? [] : [[value.id, id] as const]),
	]);
	return { ids: new Map([...ids, ...own]), rows: more, typed: { ...typed, ...pointing(own, Object.assign({}, ...inside)) } };
}

function withRows(plan: Common & RowsPlan, path: string, rows: readonly RowDraft[], values: readonly unknown[]): Added {
	const added = values.reduce<Added>((before, value) => withRow(plan, path, before, value), { ids: new Map(), rows, typed: {} });
	return { ...added, typed: pointing(added.ids, added.typed) };
}

// Rows that a page adds come after what somebody wrote. An empty row that nobody wrote in gives its place to them.
export function addedRows(
	plan: Common & RowsPlan,
	path: string,
	{ drafts, typed }: { readonly drafts: Values; readonly typed: Values },
	values: readonly unknown[],
): Added {
	function isBlank(row: RowDraft) {
		return row.gone === undefined && isNew(row) && !Object.keys(typed).some((at) => at.startsWith(`${path}.${keyOf(row)}.`));
	}
	const rows = withGone(drafts[path]);
	const added = withRows(plan, path, rows, values);
	const blank = rows.filter(isBlank);
	const stand = rowsIn(added.rows).length - blank.length;
	const keep = blank.slice(0, Math.max(0, plan.least - stand));
	return { ...added, rows: [...added.rows.filter((row) => !blank.includes(row)), ...keep] };
}
