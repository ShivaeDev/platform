import {
	type Expression,
	isArrayLiteralExpression,
	isAsExpression,
	isBigIntLiteral,
	isClassDeclaration,
	isComputedPropertyName,
	isExportAssignment,
	isExportDeclaration,
	isFunctionDeclaration,
	isIdentifier,
	isNamedExports,
	isNumericLiteral,
	isObjectLiteralExpression,
	isParenthesizedExpression,
	isPrefixUnaryExpression,
	isPropertyAssignment,
	isQualifiedName,
	isSatisfiesExpression,
	isShorthandPropertyAssignment,
	isTypeAssertion,
	isTypeQueryNode,
	isVariableStatement,
	type Node,
	type SourceFile,
	SyntaxKind,
	type TypeNode,
} from "@typescript/native/ast";
import { isExported } from "#compiler/nodes.ts";

const CONSTANT_CASE = /^[A-Z][A-Z0-9]*(?:_[A-Z0-9]+)*$/u;

const LITERALS: ReadonlySet<SyntaxKind> = new Set([
	SyntaxKind.BigIntLiteral,
	SyntaxKind.FalseKeyword,
	SyntaxKind.NoSubstitutionTemplateLiteral,
	SyntaxKind.NullKeyword,
	SyntaxKind.NumericLiteral,
	SyntaxKind.RegularExpressionLiteral,
	SyntaxKind.StringLiteral,
	SyntaxKind.TrueKeyword,
]);

export function plainData(node: Expression | undefined): boolean {
	if (node === undefined) {
		return false;
	}
	if (isParenthesizedExpression(node) || isAsExpression(node) || isTypeAssertion(node) || isSatisfiesExpression(node)) {
		return plainData(node.expression);
	}
	if (isIdentifier(node)) {
		return CONSTANT_CASE.test(node.text);
	}
	if (isPrefixUnaryExpression(node)) {
		return (
			(node.operator === SyntaxKind.PlusToken || node.operator === SyntaxKind.MinusToken)
			&& (isNumericLiteral(node.operand) || isBigIntLiteral(node.operand))
		);
	}
	if (isArrayLiteralExpression(node)) {
		return node.elements.every(plainData);
	}
	if (isObjectLiteralExpression(node)) {
		return node.properties.every((property) =>
			isPropertyAssignment(property)
				? !isComputedPropertyName(property.name) && plainData(property.initializer)
				: isShorthandPropertyAssignment(property) && isIdentifier(property.name) && CONSTANT_CASE.test(property.name.text),
		);
	}
	return LITERALS.has(node.kind);
}

export function constantType(node: TypeNode, constants: readonly string[]): boolean {
	let queries = 0;
	let valid = true;
	function visit(child: Node): void {
		if (isTypeQueryNode(child)) {
			queries += 1;
			let name = child.exprName;
			while (isQualifiedName(name)) {
				name = name.left;
			}
			valid &&= constants.includes(name.text);
		} else {
			child.forEachChild(visit);
		}
	}
	visit(node);
	return valid && queries > 0;
}

export function knownDataExports(source: SourceFile, names: readonly string[]): boolean {
	return source.statements.every((statement) => {
		if (isExportDeclaration(statement)) {
			return (
				statement.moduleSpecifier === undefined
				&& statement.exportClause !== undefined
				&& isNamedExports(statement.exportClause)
				&& statement.exportClause.elements.every((entry) =>
					names.includes(entry.name.text === "default" ? (entry.propertyName ?? entry.name).text : entry.name.text),
				)
			);
		}
		if (isExportAssignment(statement)) {
			return plainData(statement.expression);
		}
		if (!isExported(statement)) {
			return true;
		}
		if (isVariableStatement(statement)) {
			return statement.declarationList.declarations.every((entry) => isIdentifier(entry.name));
		}
		return !(isFunctionDeclaration(statement) || isClassDeclaration(statement));
	});
}
