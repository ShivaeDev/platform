import { Effect } from "effect";
import type { SqlClient } from "effect/sql";
import type { Compiled } from "#test/recorded.ts";

interface PlanNode {
	readonly "Actual Loops": number;
	readonly "Actual Rows": number;
	readonly "Index Cond"?: string;
	readonly "Node Type": string;
	readonly Plans?: readonly PlanNode[];
	readonly "Relation Name"?: string;
}

function nodesOf(plan: PlanNode): readonly PlanNode[] {
	return [plan, ...(plan.Plans ?? []).flatMap(nodesOf)];
}

// How PostgreSQL runs the last of the statements.
export const queryPlan = Effect.fnUntraced(function* (sql: SqlClient.SqlClient, statements: readonly Compiled[]) {
	const [text, values] = statements.at(-1) ?? ["", []];
	const rows = yield* sql.unsafe<{ readonly "QUERY PLAN": readonly { readonly Plan: PlanNode }[] }>(`explain (analyze, format json) ${text}`, values);
	const nodes = rows.flatMap((row) => row["QUERY PLAN"].flatMap(({ Plan }) => nodesOf(Plan)));
	const scans = nodes.filter((node) => node["Relation Name"] !== undefined && node["Actual Loops"] > 0);
	return {
		conditions: scans.map((node) => node["Index Cond"]),
		rowsRead: scans.reduce((total, node) => total + node["Actual Rows"] * node["Actual Loops"], 0),
		scans: [...new Set(scans.map((node) => node["Node Type"]))],
	};
});
