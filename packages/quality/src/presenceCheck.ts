import { type Expression, isBinaryExpression, SyntaxKind } from "@typescript/native/ast";
import { type Checker, TypeFlags } from "@typescript/native/sync";

export function presenceCheck(checker: Checker, value: Expression): boolean {
	const comparison = value.parent;
	if (!isBinaryExpression(comparison)) {
		return false;
	}
	const operator = comparison.operatorToken.kind;
	const other = comparison.left === value ? comparison.right : comparison.left;
	return (
		(operator === SyntaxKind.EqualsEqualsEqualsToken
			|| operator === SyntaxKind.ExclamationEqualsEqualsToken
			|| operator === SyntaxKind.EqualsEqualsToken
			|| operator === SyntaxKind.ExclamationEqualsToken)
		&& (checker.getTypeAtLocation(other).flags & (TypeFlags.Undefined | TypeFlags.Null)) !== 0
	);
}
