import {
	type Expression,
	isCallExpression,
	isIdentifier,
	isPropertyAssignment,
	isShorthandPropertyAssignment,
	isSpreadAssignment,
	isStringLiteral,
	isVariableStatement,
	type ObjectLiteralElementLike,
	type ObjectLiteralExpression,
	type SourceFile,
	type VariableDeclaration,
} from "typescript/ast";
import { isExported } from "#exportedVariables.ts";
import { importedNames } from "#importedNames.ts";

export interface ModuleCall {
	readonly definition: Expression | undefined;
	readonly exported: boolean;
	readonly variable: VariableDeclaration;
}

const DEFINE_MODULE = "@shivaedev/contract/defineModule.ts";

// Found by syntax alone, so discovery and the cache need no program.
export function moduleCalls(source: SourceFile): readonly ModuleCall[] {
	const locals = importedNames(source, DEFINE_MODULE, "defineModule").named;
	if (locals.size === 0) {
		return [];
	}
	return source.statements.flatMap((statement) => {
		if (!isVariableStatement(statement)) {
			return [];
		}
		const exported = isExported(statement);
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
