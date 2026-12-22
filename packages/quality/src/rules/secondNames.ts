import {
	type Expression,
	type FunctionDeclaration,
	type FunctionLikeDeclaration,
	isArrowFunction,
	isAsExpression,
	isCallExpression,
	isExportDeclaration,
	isFunctionDeclaration,
	isFunctionExpression,
	isIdentifier,
	isNamedExports,
	isObjectLiteralExpression,
	isParenthesizedExpression,
	isPropertyAssignment,
	isSatisfiesExpression,
	isShorthandPropertyAssignment,
	isSpreadAssignment,
	isSpreadElement,
	isVariableDeclaration,
	isVariableStatement,
	type Node,
	type SourceFile,
	type Statement,
	SyntaxKind,
	type VariableDeclaration,
} from "@typescript/native/ast";
import { isExported } from "#compiler/nodes.ts";
import { importOrigins, originOf } from "#rules/importOrigins.ts";
import { registersAppModule } from "#rules/registersAppModule.ts";
import { importBindings } from "#ts7/rules/stories/importBindings.ts";
import { singleReturn } from "#ts7/rules/stories/singleReturn.ts";

function forwarding(node: FunctionLikeDeclaration, origins: ReadonlyMap<string, string>): string | undefined {
	if (node.body === undefined || node.asteriskToken !== undefined || node.modifiers?.some((modifier) => modifier.kind === SyntaxKind.AsyncKeyword)) {
		return undefined;
	}
	const call = singleReturn(node.body);
	if (
		call === undefined
		|| !isCallExpression(call)
		|| call.questionDotToken !== undefined
		|| call.typeArguments !== undefined
		|| call.arguments.length !== node.parameters.length
	) {
		return undefined;
	}
	const visible = new Map(origins);
	for (const [index, parameter] of node.parameters.entries()) {
		const argument = call.arguments[index];
		if (!isIdentifier(parameter.name) || parameter.initializer !== undefined || argument === undefined) {
			return undefined;
		}
		const value = isSpreadElement(argument) ? argument.expression : argument;
		if (!isIdentifier(value) || value.text !== parameter.name.text || Boolean(parameter.dotDotDotToken) !== isSpreadElement(argument)) {
			return undefined;
		}
		visible.delete(parameter.name.text);
	}
	return originOf(call.expression, visible);
}

function valueOrigins(node: Expression, origins: ReadonlyMap<string, string>): readonly string[] {
	if (isParenthesizedExpression(node) || isAsExpression(node) || isSatisfiesExpression(node)) {
		return valueOrigins(node.expression, origins);
	}
	const origin = originOf(node, origins);
	if (origin !== undefined) {
		return [origin];
	}
	if (isArrowFunction(node) || isFunctionExpression(node)) {
		const module = forwarding(node, origins);
		return module === undefined ? [] : [module];
	}
	if (isObjectLiteralExpression(node)) {
		const modules = node.properties.map((property) => {
			if (isShorthandPropertyAssignment(property) && isIdentifier(property.name)) {
				return valueOrigins(property.name, origins);
			}
			if (isPropertyAssignment(property)) {
				return valueOrigins(property.initializer, origins);
			}
			if (isSpreadAssignment(property)) {
				return valueOrigins(property.expression, origins);
			}
			return [];
		});
		return modules.length > 0 && modules.every((module) => module.length > 0) ? modules.flat() : [];
	}
	return [];
}

export interface SecondName {
	readonly modules: readonly string[];
	readonly node: Node;
}

function exportedNames(source: SourceFile): ReadonlySet<string> {
	return new Set(
		source.statements.flatMap((statement) =>
			isExportDeclaration(statement)
			&& statement.moduleSpecifier === undefined
			&& statement.exportClause !== undefined
			&& isNamedExports(statement.exportClause)
				? statement.exportClause.elements.map((element) => (element.propertyName ?? element.name).text)
				: [],
		),
	);
}

function declarations(statement: Statement, exported: ReadonlySet<string>): readonly (VariableDeclaration | FunctionDeclaration)[] {
	const publicStatement = isExported(statement);
	let nodes: readonly (VariableDeclaration | FunctionDeclaration)[] = [];
	if (isVariableStatement(statement)) {
		nodes = statement.declarationList.declarations;
	} else if (isFunctionDeclaration(statement)) {
		nodes = [statement];
	}
	return nodes.filter((node) => node.name !== undefined && isIdentifier(node.name) && (publicStatement || exported.has(node.name.text)));
}

function declarationOrigins(
	node: VariableDeclaration | FunctionDeclaration,
	origins: ReadonlyMap<string, string>,
	source: SourceFile,
): readonly string[] {
	if (isVariableDeclaration(node)) {
		return node.initializer === undefined ? [] : valueOrigins(node.initializer, origins);
	}
	const overloaded = source.statements.some((other) => isFunctionDeclaration(other) && other !== node && other.name?.text === node.name?.text);
	const module = overloaded ? undefined : forwarding(node, origins);
	return module === undefined ? [] : [module];
}

export function secondNames(source: SourceFile): readonly SecondName[] {
	const origins = importOrigins(source);
	const bindings = importBindings(source);
	const exported = exportedNames(source);
	return source.statements.flatMap((statement) =>
		declarations(statement, exported).flatMap((node) => {
			if (isVariableDeclaration(node) && node.initializer !== undefined && registersAppModule(node.initializer, bindings)) {
				return [];
			}
			const modules = declarationOrigins(node, origins, source);
			return modules.length === 0 ? [] : [{ modules: [...new Set(modules)], node }];
		}),
	);
}
