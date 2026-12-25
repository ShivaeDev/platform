import {
	type Expression,
	isAsExpression,
	isIdentifier,
	isPropertyAccessExpression,
	isSatisfiesExpression,
	isTypeReferenceNode,
	type TypeNode,
	type VariableDeclaration,
} from "typescript/ast";
import { registersWithPlatform } from "#rules/registersWithPlatform.ts";
import type { ImportBindings } from "#rules/stories/importBindings.ts";

const CONSTANT = /^[A-Z][A-Z0-9_]*$/u;
const VERSIONED = /V\d+$/u;

function isRecord(type: TypeNode | undefined, bindings: ImportBindings): boolean {
	if (type === undefined || !isTypeReferenceNode(type) || !isIdentifier(type.typeName) || bindings.has(type.typeName.text)) {
		return false;
	}
	return type.typeName.text === "Record" || (type.typeName.text === "Readonly" && isRecord(type.typeArguments?.[0], bindings));
}

function collects(value: Expression, bindings: ImportBindings): boolean {
	return (
		(isSatisfiesExpression(value) && (isRecord(value.type, bindings) || collects(value.expression, bindings)))
		|| (isAsExpression(value) && collects(value.expression, bindings))
	);
}

// The export says something the import does not: which entries a lookup table holds, which constant was picked, which version is current, or what Platform consumes.
export function addsMeaning({ initializer, name, type }: VariableDeclaration, bindings: ImportBindings): boolean {
	if (initializer === undefined || !isIdentifier(name)) {
		return false;
	}
	if (registersWithPlatform(initializer, bindings)) {
		return true;
	}
	if (isIdentifier(initializer)) {
		return VERSIONED.test(initializer.text);
	}
	if (isPropertyAccessExpression(initializer)) {
		return CONSTANT.test(name.text) && CONSTANT.test(initializer.name.text) && name.text !== initializer.name.text;
	}
	return isRecord(type, bindings) || collects(initializer, bindings);
}
