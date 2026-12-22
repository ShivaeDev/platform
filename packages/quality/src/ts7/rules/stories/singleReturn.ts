import { type ConciseBody, type Expression, isBlock, isReturnStatement } from "@typescript/native/ast";

// The value a function gives back when it does nothing else.
export function singleReturn(body: ConciseBody): Expression | undefined {
	if (!isBlock(body)) {
		return body;
	}
	const [statement, ...others] = body.statements;
	return statement !== undefined && others.length === 0 && isReturnStatement(statement) ? statement.expression : undefined;
}
