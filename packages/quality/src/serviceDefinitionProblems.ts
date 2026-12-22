import {
	type CallExpression,
	type Expression,
	isArrowFunction,
	isCallExpression,
	isComputedPropertyName,
	isIdentifier,
	isObjectLiteralExpression,
	isPropertyAccessExpression,
	isPropertyAssignment,
	isShorthandPropertyAssignment,
	type Node,
	type ObjectLiteralElementLike,
	type ObjectLiteralExpression,
} from "@typescript/native/ast";
import { serviceProperty } from "#serviceAssemblySyntax.ts";
import type { ImportBindings } from "#ts7/rules/stories/importBindings.ts";
import { singleReturn } from "#ts7/rules/stories/singleReturn.ts";
import { unwrapped } from "#ts7/rules/stories/syntax.ts";

export interface ServiceAssemblyProblem {
	readonly message: string;
	readonly node: Node;
}

const GENERIC_METHOD = "@shivaedev/service/genericMethod.ts";

const CONFIG_MEMBERS = new Set(["id", "initialize", "methods", "requires"]);

function listsMember(member: ObjectLiteralElementLike): boolean {
	return (isPropertyAssignment(member) || isShorthandPropertyAssignment(member)) && isIdentifier(member.name) && CONFIG_MEMBERS.has(member.name.text);
}

function isImported(node: Expression, bindings: ImportBindings): boolean {
	const value = unwrapped(node);
	return isIdentifier(value) && bindings.has(value.text);
}

function isEffectVoid(node: Expression, bindings: ImportBindings): boolean {
	const value = unwrapped(node);
	if (!(isPropertyAccessExpression(value) && value.name.text === "void")) {
		return false;
	}
	const effect = isIdentifier(value.expression) ? bindings.get(value.expression.text) : undefined;
	return (effect?.module === "effect" && effect.imported === "Effect") || effect?.module === "effect/Effect";
}

function isOperation(node: Expression, bindings: ImportBindings): boolean {
	const value = unwrapped(node);
	if (!isCallExpression(value)) {
		return isImported(value, bindings);
	}
	const called = unwrapped(value.expression);
	const [method] = value.arguments;
	return isIdentifier(called) && bindings.get(called.text)?.module === GENERIC_METHOD
		? method !== undefined && isOperation(method, bindings)
		: isImported(called, bindings);
}

function isOperationMember(member: ObjectLiteralElementLike, bindings: ImportBindings): boolean {
	if (isShorthandPropertyAssignment(member)) {
		return isIdentifier(member.name) && isImported(member.name, bindings);
	}
	return isPropertyAssignment(member) && !isComputedPropertyName(member.name) && isOperation(member.initializer, bindings);
}

function inventoryOf(methods: Expression): ObjectLiteralExpression | undefined {
	const listed = isArrowFunction(methods) && methods.body !== undefined ? singleReturn(methods.body) : undefined;
	const value = listed === undefined ? undefined : unwrapped(listed);
	return value !== undefined && isObjectLiteralExpression(value) ? value : undefined;
}

// The one function an assembly file may hold.
export function inventoriedMethods({ arguments: [config] }: CallExpression): readonly Expression[] {
	const methods = config !== undefined && isObjectLiteralExpression(config) ? serviceProperty(config, "methods") : undefined;
	return methods !== undefined && inventoryOf(methods) !== undefined ? [methods] : [];
}

export function serviceDefinitionProblems(definition: CallExpression, bindings: ImportBindings): readonly ServiceAssemblyProblem[] {
	const [config] = definition.arguments;
	if (config === undefined || !isObjectLiteralExpression(config)) {
		return [{ message: "Inline the service inventory.", node: definition }];
	}
	const initialize = serviceProperty(config, "initialize");
	const methods = serviceProperty(config, "methods");
	const inventory = methods === undefined ? undefined : inventoryOf(methods);
	return [
		...config.properties
			.filter((member) => !listsMember(member))
			.map((node) => ({
				message: "List id, initialize, methods, and requires directly; computed members and spreads cannot hide the service inventory.",
				node,
			})),
		...(initialize === undefined || isImported(initialize, bindings) || isEffectVoid(initialize, bindings)
			? []
			: [{ message: "Reference a named initializer export or use Effect.void.", node: initialize }]),
		...(methods === undefined || inventory !== undefined ? [] : [{ message: "Keep methods as a direct operation inventory.", node: methods }]),
		...(inventory?.properties ?? [])
			.filter((member) => !isOperationMember(member, bindings))
			.map((node) => ({
				message: "Reference a named Effect.fn operation export that yields its dependencies. Use a state factory only for owned lifetime state.",
				node,
			})),
	];
}
