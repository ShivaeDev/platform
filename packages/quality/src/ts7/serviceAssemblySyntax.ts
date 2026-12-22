import {
	type CallExpression,
	type Expression,
	type FunctionLikeDeclaration,
	isArrowFunction,
	isAsExpression,
	isBlock,
	isCallExpression,
	isComputedPropertyName,
	isFunctionDeclaration,
	isFunctionExpression,
	isIdentifier,
	isMethodDeclaration,
	isObjectLiteralExpression,
	isParenthesizedExpression,
	isPropertyAccessExpression,
	isPropertyAssignment,
	isReturnStatement,
	isSatisfiesExpression,
	isShorthandPropertyAssignment,
	isVariableStatement,
	type Node,
	type ObjectLiteralElementLike,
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

const CONFIG_MEMBERS = new Set(["id", "initialize", "methods", "requires"]);

export function invalidServiceMembers(config: ObjectLiteralExpression): readonly ObjectLiteralElementLike[] {
	return config.properties.filter(
		(member) =>
			!((isPropertyAssignment(member) || isShorthandPropertyAssignment(member)) && isIdentifier(member.name) && CONFIG_MEMBERS.has(member.name.text)),
	);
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

export function returnedServiceMethods(value: Expression): ObjectLiteralExpression | undefined {
	if (!isArrowFunction(value)) {
		return;
	}
	if (!isBlock(value.body)) {
		const body = unwrapExpression(value.body);
		return isObjectLiteralExpression(body) ? body : undefined;
	}
	if (value.body.statements.length !== 1) {
		return;
	}
	const [statement] = value.body.statements;
	if (statement === undefined || !isReturnStatement(statement) || statement.expression === undefined) {
		return;
	}
	const result = unwrapExpression(statement.expression);
	return isObjectLiteralExpression(result) ? result : undefined;
}

export function isEffectVoid(value: Expression, effects: ReadonlySet<string>): boolean {
	return isPropertyAccessExpression(value) && isIdentifier(value.expression) && effects.has(value.expression.text) && value.name.text === "void";
}

export function isOperationReference(member: ObjectLiteralElementLike, imports: ReadonlySet<string>, generics: ReadonlySet<string>): boolean {
	if (isShorthandPropertyAssignment(member)) {
		return isIdentifier(member.name) && imports.has(member.name.text);
	}
	if (!isPropertyAssignment(member) || isComputedPropertyName(member.name)) {
		return false;
	}
	const value = unwrapExpression(member.initializer);
	if (isIdentifier(value)) {
		return imports.has(value.text);
	}
	if (isCallExpression(value) && isIdentifier(value.expression) && generics.has(value.expression.text)) {
		const method = value.arguments[0];
		return method !== undefined && isOperationValue(unwrapExpression(method), imports);
	}
	return isOperationValue(value, imports);
}

function isOperationValue(value: Expression, imports: ReadonlySet<string>): boolean {
	return (
		(isIdentifier(value) && imports.has(value.text))
		|| (isCallExpression(value) && isIdentifier(unwrapExpression(value.expression)) && imports.has(unwrapExpression(value.expression).getText()))
	);
}

function isFunctionBody(node: Node): node is FunctionLikeDeclaration {
	return (isArrowFunction(node) || isFunctionExpression(node) || isFunctionDeclaration(node) || isMethodDeclaration(node)) && node.body !== undefined;
}

export function implementationBodies(source: SourceFile, allowed: ReadonlySet<Node>): readonly Node[] {
	const found: Node[] = [];
	function visit(node: Node): void {
		if (isFunctionBody(node) && !allowed.has(node)) {
			found.push(node);
			return;
		}
		node.forEachChild(visit);
	}
	visit(source);
	return found;
}
