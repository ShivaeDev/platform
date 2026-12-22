import {
	type ArrowFunction,
	type Block,
	type CallExpression,
	type Expression,
	type FunctionDeclaration,
	type FunctionExpression,
	isArrowFunction,
	isBlock,
	isFunctionDeclaration,
	isFunctionExpression,
	isIdentifier,
	isSourceFile,
	isVariableStatement,
	type Node,
	type SourceFile as Tree,
} from "@typescript/native/ast";
import { type BuildBindings, buildEntryValue } from "#buildEntryValue.ts";
import type { BuildModules } from "#buildModules.ts";
import { importedName } from "#importedName.ts";

type Helper = FunctionDeclaration | FunctionExpression | ArrowFunction;

export function buildArguments(helper: Helper, call: CallExpression, bindings: BuildBindings): BuildBindings {
	const given = helper.parameters.flatMap((parameter, index) => {
		const value = call.arguments[index] ?? parameter.initializer;
		return value === undefined ? [] : [[parameter, buildEntryValue(value, bindings)] as const];
	});
	return new Map([...bindings, ...given]);
}

function isFunctionValue(node: Expression | undefined): node is ArrowFunction | FunctionExpression {
	return node !== undefined && (isArrowFunction(node) || isFunctionExpression(node));
}

function declared(scope: Tree | Block, name: string): Helper | undefined {
	for (const statement of scope.statements) {
		if (isFunctionDeclaration(statement) && statement.name?.text === name) {
			return statement;
		}
		const value = isVariableStatement(statement)
			? statement.declarationList.declarations.find((entry) => isIdentifier(entry.name) && entry.name.text === name)?.initializer
			: undefined;
		if (isFunctionValue(value)) {
			return value;
		}
	}
	return undefined;
}

function localHelper(expression: Expression, call: CallExpression): Helper | undefined {
	if (!isIdentifier(expression)) {
		return undefined;
	}
	for (let scope: Node | undefined = call.parent; scope !== undefined; scope = scope.parent) {
		const helper = isSourceFile(scope) || isBlock(scope) ? declared(scope, expression.text) : undefined;
		if (helper !== undefined) {
			return helper;
		}
	}
	return undefined;
}

export function buildHelper(call: CallExpression, modules: BuildModules, bindings: BuildBindings): Helper | undefined {
	const expression = buildEntryValue(call.expression, bindings);
	if (isFunctionValue(expression)) {
		return expression;
	}
	const local = localHelper(expression, call);
	const imported = local === undefined ? importedName(call.expression) : undefined;
	const path = imported === undefined ? undefined : modules.imported(call, imported.module);
	const tree = path === undefined ? undefined : modules.building.get(path);
	return tree === undefined || imported === undefined ? local : declared(tree, imported.imported);
}
