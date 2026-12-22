import {
	type Expression,
	isArrowFunction,
	isCallExpression,
	isElementAccessExpression,
	isExpression,
	isFunctionExpression,
	isIdentifier,
	isObjectLiteralExpression,
	isParameterDeclaration,
	isPropertyAccessExpression,
	isVariableDeclaration,
	type Node,
	type ParameterDeclaration,
	type SourceFile,
} from "@typescript/native/ast";
import type { Checker, Symbol as TypeScriptSymbol } from "@typescript/native/sync";
import type { PackageProgram } from "#compiler/packageProgram.ts";
import { symbolAt, targetOf } from "#compiler/symbols.ts";
import { parameterOrigins } from "#ts7/parameterOrigins.ts";
import { serviceAssemblyImports } from "#ts7/serviceAssemblyImports.ts";
import { directServiceDefinitions, serviceProperty } from "#ts7/serviceAssemblySyntax.ts";
import { effectApi, resolvedValue } from "#ts7/serviceModelSyntax.ts";

function wrappedCallArguments(checker: Checker, parameter: ParameterDeclaration, sources: readonly SourceFile[]): readonly Expression[] | undefined {
	const callback = parameter.parent;
	if (
		!(
			(isArrowFunction(callback) || isFunctionExpression(callback))
			&& isCallExpression(callback.parent)
			&& callback.parent.arguments.includes(callback)
		)
	) {
		return undefined;
	}
	const wrapper = callback.parent;
	if (!(isCallExpression(wrapper.expression) && effectApi(checker, wrapper.expression.expression, "fn"))) {
		return undefined;
	}
	const declaration = wrapper.parent;
	if (!(isVariableDeclaration(declaration) && declaration.initializer === wrapper && isIdentifier(declaration.name))) {
		return undefined;
	}
	const symbol = symbolAt(checker, declaration.name);
	if (symbol === undefined) {
		return undefined;
	}
	function resolvedSymbol(value: TypeScriptSymbol | undefined): TypeScriptSymbol | undefined {
		return value === undefined ? undefined : targetOf(checker, value);
	}
	const position = callback.parameters.indexOf(parameter);
	const arguments_: Expression[] = [];
	for (const source of sources) {
		function visit(node: Node): void {
			if (isCallExpression(node) && isIdentifier(node.expression) && resolvedSymbol(symbolAt(checker, node.expression)) === resolvedSymbol(symbol)) {
				const argument = node.arguments[position];
				if (argument !== undefined) {
					arguments_.push(argument);
				}
			}
			node.forEachChild(visit);
		}
		visit(source);
	}
	return arguments_;
}

export function ownedServiceParameters(compiled: PackageProgram, sources: readonly SourceFile[]) {
	const { checker } = compiled;
	const states = new Set<Node>();
	for (const source of sources) {
		for (const definition of directServiceDefinitions(source, serviceAssemblyImports(source).definitions)) {
			const config = definition.arguments[0];
			const methods = config !== undefined && isObjectLiteralExpression(config) ? serviceProperty(config, "methods") : undefined;
			const state = methods !== undefined && isArrowFunction(methods) ? methods.parameters[0] : undefined;
			if (state !== undefined) {
				states.add(state);
			}
		}
	}
	const originates = parameterOrigins(compiled, sources);
	const results = new Map<ParameterDeclaration, boolean>();
	const wrappedArguments = new Map<ParameterDeclaration, readonly Expression[] | undefined>();
	function owned(parameter: ParameterDeclaration, active: ReadonlySet<ParameterDeclaration> = new Set()): boolean {
		if (active.has(parameter)) {
			return false;
		}
		const cached = results.get(parameter);
		if (cached !== undefined) {
			return cached;
		}
		const visited = new Set([...active, parameter]);
		const wrapped = wrappedArguments.has(parameter) ? wrappedArguments.get(parameter) : wrappedCallArguments(checker, parameter, sources);
		wrappedArguments.set(parameter, wrapped);
		if (wrapped !== undefined) {
			const result = wrapped.length > 0 && wrapped.every((argument) => ownedValue(argument, visited));
			results.set(parameter, result);
			return result;
		}
		const result = originates(parameter, (value) => ownedValue(value, visited));
		results.set(parameter, result);
		return result;
	}
	function rootParameter(value: Node): ParameterDeclaration | undefined {
		let origin = value;
		while (isPropertyAccessExpression(origin) || isElementAccessExpression(origin)) {
			origin = origin.expression;
		}
		const root = isIdentifier(origin) ? symbolAt(checker, origin)?.valueDeclaration?.resolve() : undefined;
		return root !== undefined && isParameterDeclaration(root) ? root : undefined;
	}
	function isOwnedState(value: Node): boolean {
		const declaration = isIdentifier(value) ? symbolAt(checker, value)?.valueDeclaration?.resolve() : value;
		const root = rootParameter(value);
		return (declaration !== undefined && states.has(declaration)) || (root !== undefined && states.has(root));
	}
	function ownedValue(value: Node, active: ReadonlySet<ParameterDeclaration>): boolean {
		if (isOwnedState(value)) {
			return true;
		}
		const root = rootParameter(value);
		if (root !== undefined && owned(root, active)) {
			return true;
		}
		if (!isExpression(value)) {
			return false;
		}
		const resolved = resolvedValue(checker, value);
		return resolved !== value && isExpression(resolved) && ownedValue(resolved, active);
	}
	return (parameter: ParameterDeclaration): boolean => states.size > 0 && owned(parameter);
}
