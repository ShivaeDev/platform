import {
	type Expression,
	isBlock,
	isCallExpression,
	isFunctionDeclaration,
	isIdentifier,
	isModuleBlock,
	isPropertyAccessExpression,
	isSourceFile,
	isTaggedTemplateExpression,
	isVariableDeclaration,
	type Node,
	SyntaxKind,
	type TypeNode,
} from "@typescript/native/ast";
import type { ImportBindings } from "#ts7/rules/stories/importBindings.ts";
import { singleReturn } from "#ts7/rules/stories/singleReturn.ts";
import { unparenthesized } from "#ts7/rules/stories/syntax.ts";

function concrete(type: TypeNode | undefined): boolean {
	return type !== undefined && type.kind !== SyntaxKind.UnknownKeyword;
}

function calledMethod(node: Expression, bindings: ImportBindings): string | undefined {
	if (!(isCallExpression(node) && isPropertyAccessExpression(node.expression) && isIdentifier(node.expression.expression))) {
		return undefined;
	}
	const owner = node.expression.expression.text;
	const binding = bindings.get(owner);
	const imported = binding?.module === "effect" ? binding.imported : owner;
	return `${binding?.module === "effect/Context" ? "Context" : imported}.${node.expression.name.text}`;
}

function bindingCast(node: Node, bindings: ImportBindings): string | undefined {
	if (!isVariableDeclaration(node) || node.initializer === undefined) {
		return undefined;
	}
	const method = calledMethod(unparenthesized(node.initializer), bindings);
	if (method === "JSON.parse" && concrete(node.type)) {
		return `Assigns JSON.parse directly to ${node.type?.getText()}. Keep the result unknown and use Schema.decodeUnknownEffect with a schema for that declared type.`;
	}
	if (method === "Reflect.get" && node.type?.kind !== SyntaxKind.UnknownKeyword) {
		return "Binds an unchecked Reflect.get result. Read the property after Predicate.hasProperty, or add the field to the object's Schema.";
	}
	return undefined;
}

function hasMapUnsafe(node: Node): boolean {
	return (isPropertyAccessExpression(node) && node.name.text === "mapUnsafe") || node.forEachChild(hasMapUnsafe) === true;
}

function identityOverload(node: Node): string | undefined {
	if (!isFunctionDeclaration(node) || node.body === undefined || node.type?.kind !== SyntaxKind.UnknownKeyword || node.name === undefined) {
		return undefined;
	}
	const { name, parameters, parent } = node;
	const value = singleReturn(node.body);
	const returned = value === undefined ? undefined : unparenthesized(value);
	if (
		!(
			returned !== undefined
			&& isIdentifier(returned)
			&& parameters.some((parameter) => isIdentifier(parameter.name) && parameter.name.text === returned.text)
		)
	) {
		return undefined;
	}
	const siblings = isSourceFile(parent) || isBlock(parent) || isModuleBlock(parent) ? parent.statements : [];
	const overload = [...siblings]
		.filter(isFunctionDeclaration)
		.find((sibling) => sibling.body === undefined && sibling.name?.text === name.text && concrete(sibling.type));
	return overload === undefined
		? undefined
		: `An identity overload hides an unknown return value. Give the implementation the declared overload return type ${overload.type?.getText()} and let TypeScript check it; decode unknown input with Schema.decodeUnknownEffect.`;
}

export function hiddenCast(node: Node, bindings: ImportBindings): string | undefined {
	if (isTaggedTemplateExpression(node) && node.typeArguments?.length && isIdentifier(node.tag) && node.tag.text === "sql") {
		return SQL_ROW_CAST;
	}
	if (isCallExpression(node) && calledMethod(node, bindings) === "Context.makeUnsafe" && node.arguments.some(hasMapUnsafe)) {
		return "Retags a Context through mapUnsafe. Preserve its declared Context service type and use Context.add or Effect.provideService for the required services.";
	}
	return bindingCast(node, bindings) ?? identityOverload(node);
}

export const SQL_ROW_CAST =
	"Declares SQL rows with a generic instead of checking them. Use SqlSchema.findAll or SqlSchema.findOne with the declared row schema to decode the result.";
