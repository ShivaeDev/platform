import {
	type CallExpression,
	type Expression,
	isAsExpression,
	isCallExpression,
	isIdentifier,
	isParenthesizedExpression,
	isPropertyAssignment,
	isSatisfiesExpression,
	isShorthandPropertyAssignment,
	isVariableStatement,
	type ObjectLiteralExpression,
	type SourceFile,
} from "@typescript/native/ast";

export function unwrapExpression(expression: Expression): Expression {
	if (isParenthesizedExpression(expression) || isAsExpression(expression) || isSatisfiesExpression(expression)) {
		return unwrapExpression(expression.expression);
	}
	return expression;
}

export function directServiceDefinitions(source: SourceFile, names: ReadonlySet<string>): readonly CallExpression[] {
	const found: CallExpression[] = [];
	for (const statement of source.statements) {
		if (!isVariableStatement(statement)) {
			continue;
		}
		for (const declaration of statement.declarationList.declarations) {
			if (declaration.initializer === undefined) {
				continue;
			}
			const value = unwrapExpression(declaration.initializer);
			if (!isCallExpression(value)) {
				continue;
			}
			const called = unwrapExpression(value.expression);
			if (isIdentifier(called) && names.has(called.text)) {
				found.push(value);
			}
		}
	}
	return found;
}

export function serviceProperty(object: ObjectLiteralExpression, name: string): Expression | undefined {
	const member = object.properties.find(
		(candidate) =>
			(isPropertyAssignment(candidate) || isShorthandPropertyAssignment(candidate)) && isIdentifier(candidate.name) && candidate.name.text === name,
	);
	if (member !== undefined && isPropertyAssignment(member)) {
		return member.initializer;
	}
	return member !== undefined && isShorthandPropertyAssignment(member) && isIdentifier(member.name) ? member.name : undefined;
}
