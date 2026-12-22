import {
	type Expression,
	isCallExpression,
	isIdentifier,
	isImportDeclaration,
	isNamedImports,
	isPropertyAssignment,
	isShorthandPropertyAssignment,
	isSpreadAssignment,
	isStringLiteral,
	isVariableStatement,
	type ObjectLiteralElementLike,
	type ObjectLiteralExpression,
	type SourceFile,
	SyntaxKind,
	type VariableDeclaration,
} from "@typescript/native/ast";

export interface ModuleCall {
	readonly definition: Expression | undefined;
	readonly exported: boolean;
	readonly variable: VariableDeclaration;
}

function importsDefineModule(source: SourceFile): ReadonlySet<string> {
	const locals = new Set<string>();
	for (const statement of source.statements) {
		const bindings = isImportDeclaration(statement) ? statement.importClause?.namedBindings : undefined;
		if (bindings !== undefined && isNamedImports(bindings)) {
			for (const element of bindings.elements) {
				if ((element.propertyName ?? element.name).text === "defineModule") {
					locals.add(element.name.text);
				}
			}
		}
	}
	return locals;
}

// Found by syntax alone, so discovery and the cache need no program.
export function moduleCalls(source: SourceFile): readonly ModuleCall[] {
	const locals = importsDefineModule(source);
	if (locals.size === 0) {
		return [];
	}
	return source.statements.flatMap((statement) => {
		if (!isVariableStatement(statement)) {
			return [];
		}
		const exported = statement.modifiers?.some((modifier) => modifier.kind === SyntaxKind.ExportKeyword) === true;
		return statement.declarationList.declarations.flatMap((variable) => {
			const call = variable.initializer;
			return call !== undefined && isCallExpression(call) && isIdentifier(call.expression) && locals.has(call.expression.text)
				? [{ definition: call.arguments[0], exported, variable }]
				: [];
		});
	});
}

export function propertyOf(literal: ObjectLiteralExpression, name: string): ObjectLiteralElementLike | undefined {
	return literal.properties.find(
		(property) => !isSpreadAssignment(property) && (isIdentifier(property.name) || isStringLiteral(property.name)) && property.name.text === name,
	);
}

export function initializerOf(property: ObjectLiteralElementLike | undefined): Expression | undefined {
	if (property === undefined) {
		return undefined;
	}
	if (isPropertyAssignment(property)) {
		return property.initializer;
	}
	return isShorthandPropertyAssignment(property) && isIdentifier(property.name) ? property.name : undefined;
}
