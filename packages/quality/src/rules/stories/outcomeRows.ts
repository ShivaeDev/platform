import { type Expression, isArrayLiteralExpression, isCallExpression, type SourceFile } from "typescript/ast";
import { calledName } from "#rules/stories/calledName.ts";
import { nodesWhere, unwrapped } from "#rules/stories/syntax.ts";

interface OutcomeRow {
	readonly expected: Expression | undefined;
	readonly source: Expression | undefined;
}

function cells(node: Expression | undefined): readonly Expression[] {
	const list = node === undefined ? undefined : unwrapped(node);
	return list !== undefined && isArrayLiteralExpression(list) ? list.elements : [];
}

export function outcomeRows(tree: SourceFile): readonly OutcomeRow[] {
	return nodesWhere(tree, isCallExpression)
		.filter((call) => calledName(call) === "outcomes")
		.flatMap((call) => cells(call.arguments[0]))
		.map((row) => {
			const [, source, expected] = cells(row);
			return { expected, source };
		});
}
