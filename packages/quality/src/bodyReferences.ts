import {
	type AsExpression,
	type CallExpression,
	type ElementAccessExpression,
	isAsExpression,
	isBindingElement,
	isCallExpression,
	isClassDeclaration,
	isElementAccessExpression,
	isIdentifier,
	isNonNullExpression,
	isParenthesizedExpression,
	isPropertyAccessExpression,
	isQualifiedName,
	isSatisfiesExpression,
	isStringLiteral,
	isTypeReferenceNode,
	isVariableDeclaration,
	type Node,
	type NonNullExpression,
	type ParenthesizedExpression,
	type PropertyAccessExpression,
	type SatisfiesExpression,
	type SignatureDeclaration,
} from "@typescript/native/ast";
import type { Checker } from "@typescript/native/sync";
import { type BodyReference, dataFactory, provided, serviceFactory } from "#bodyReference.ts";
import { symbolAt } from "#compiler/symbols.ts";
import { type Trace, trace } from "#compiler/trace.ts";
import { importBinding, importedReference } from "#importedReference.ts";
import { memberName } from "#ts7/rules/stories/syntax.ts";

function wrapped(node: Node): node is ParenthesizedExpression | AsExpression | SatisfiesExpression | NonNullExpression {
	return isParenthesizedExpression(node) || isAsExpression(node) || isSatisfiesExpression(node) || isNonNullExpression(node);
}

type From = Trace<BodyReference>;

function member(reference: BodyReference | undefined, name: string): BodyReference | undefined {
	return reference === undefined ? undefined : { ...reference, path: [...reference.path, name] };
}

function call(node: CallExpression, from: From): BodyReference | undefined {
	const called = from.node(node.expression);
	if ((called?.kind === "service" && called.path.length === 0) || (called?.kind === "import" && serviceFactory(called))) {
		return { kind: "service", module: called.module, path: [] };
	}
	return called?.kind === "data" || (called?.kind === "import" && dataFactory(called))
		? { kind: "data", module: called.module, path: [] }
		: undefined;
}

function property(node: PropertyAccessExpression | ElementAccessExpression, from: From, checker: Checker): BodyReference | undefined {
	const receiver = from.node(node.expression);
	if (receiver?.kind === "import" && receiver.path.length === 0) {
		const resolved = from.symbol(symbolAt(checker, isPropertyAccessExpression(node) ? node.name : node));
		if (provided(resolved)) {
			return resolved;
		}
	}
	return member(receiver, memberName(node) ?? "");
}

function expression(node: Node, from: From, checker: Checker): BodyReference | undefined {
	if (isTypeReferenceNode(node)) {
		const target = from.node(node.typeName);
		return target?.kind === "import" && dataFactory(target) ? { kind: "data", module: target.module, path: [] } : undefined;
	}
	if (isQualifiedName(node)) {
		return member(from.node(node.left), node.right.text);
	}
	if (isIdentifier(node)) {
		return from.symbol(symbolAt(checker, node));
	}
	if (isPropertyAccessExpression(node) || isElementAccessExpression(node)) {
		return property(node, from, checker);
	}
	return isCallExpression(node) ? call(node, from) : undefined;
}

function declaration(node: Node, from: From): BodyReference | undefined {
	if (isVariableDeclaration(node)) {
		const value = node.initializer ?? node.type;
		return value === undefined ? undefined : from.node(value);
	}
	if (isBindingElement(node)) {
		const name = node.propertyName ?? node.name;
		return name !== undefined && (isIdentifier(name) || isStringLiteral(name)) ? member(from.node(node.parent.parent), name.text) : undefined;
	}
	return isClassDeclaration(node)
		? node.heritageClauses
				?.flatMap((clause) => clause.types.map((base) => ("expression" in base ? from.node(base.expression) : undefined)))
				.find(provided)
		: undefined;
}

export function bodyReferences(body: SignatureDeclaration, checker: Checker) {
	const told = body.parameters[0];
	return trace<BodyReference>(checker, (node, from) => {
		if (wrapped(node)) {
			return from.node(node.expression);
		}
		if (node === told) {
			return { kind: "told", module: "", path: [] };
		}
		return importBinding(node) ? importedReference(node, from, checker) : (declaration(node, from) ?? expression(node, from, checker));
	}).node;
}
