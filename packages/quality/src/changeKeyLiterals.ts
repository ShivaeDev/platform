import {
	type Expression,
	isArrayLiteralExpression,
	isComputedPropertyName,
	isConditionalExpression,
	isIdentifier,
	isObjectLiteralExpression,
	isPropertyAssignment,
	isShorthandPropertyAssignment,
	isSpreadAssignment,
	isSpreadElement,
	isStringLiteralLikeNode,
	type Node,
	type ObjectLiteralExpression,
	type PropertyName,
} from "@typescript/native/ast";
import { unwrapped } from "#ts7/rules/stories/syntax.ts";

function literal(node: Expression): readonly Node[] {
	const value = unwrapped(node);
	return isStringLiteralLikeNode(value) ? [value] : [];
}

function propertyName(name: PropertyName): string | undefined {
	return isIdentifier(name) || isStringLiteralLikeNode(name) ? name.text : undefined;
}

function typedKey(node: ObjectLiteralExpression): boolean {
	return node.properties.some((property) => {
		if (!isPropertyAssignment(property) || propertyName(property.name) !== "_tag") {
			return false;
		}
		const tag = unwrapped(property.initializer);
		return isStringLiteralLikeNode(tag) && ["List", "Item", "Bucket"].includes(tag.text);
	});
}

function keyObject(node: ObjectLiteralExpression, record: boolean): readonly Node[] {
	const typed = typedKey(node);
	if (!(typed || record)) {
		return [];
	}
	return node.properties.flatMap((property) => {
		if (isShorthandPropertyAssignment(property)) {
			return [property.name];
		}
		if (isSpreadAssignment(property)) {
			return changeKeyLiterals(property.expression);
		}
		if (!isPropertyAssignment(property)) {
			return [];
		}
		if (typed) {
			return ["collection", "field"].includes(propertyName(property.name) ?? "") ? literal(property.initializer) : [];
		}
		return isComputedPropertyName(property.name) ? literal(property.name.expression) : [property.name];
	});
}

export function changeKeyLiterals(expression: Expression, nameOnly = false, record = true): readonly Node[] {
	const value = unwrapped(expression);
	if (isConditionalExpression(value)) {
		return [...changeKeyLiterals(value.whenTrue, nameOnly, record), ...changeKeyLiterals(value.whenFalse, nameOnly, record)];
	}
	if (nameOnly || isStringLiteralLikeNode(value)) {
		return literal(value);
	}
	if (isArrayLiteralExpression(value)) {
		return value.elements.flatMap((element) => changeKeyLiterals(element, false, false));
	}
	if (isObjectLiteralExpression(value)) {
		return keyObject(value, record);
	}
	return isSpreadElement(value) ? changeKeyLiterals(value.expression, nameOnly, record) : [];
}
