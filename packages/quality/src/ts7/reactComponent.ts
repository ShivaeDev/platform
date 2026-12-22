import {
	isArrowFunction,
	isCallSignatureDeclaration,
	isFunctionDeclaration,
	isFunctionExpression,
	isFunctionTypeNode,
	isIdentifier,
	isMethodSignatureDeclaration,
	isSourceFile,
	isVariableDeclaration,
	type Node,
	type ParameterDeclaration,
	type SourceFile,
} from "@typescript/native/ast";
import { type Checker, type Signature, type Type, TypeFlags } from "@typescript/native/sync";
import { declarationsOf, isFunctionLike, isUnionOrIntersection, signatureDeclaration } from "#compiler/nodes.ts";
import { typesOf } from "#compiler/symbols.ts";
import { browserLibraryType } from "#ts7/browserLibraryType.ts";

function reactResult(type: Type): boolean {
	const named = [type.getSymbol(), type.getAliasSymbol()].some(
		(symbol) =>
			["ReactNode", "ReactElement", "Element", "ReactPortal"].includes(symbol?.name ?? "")
			&& declarationsOf(symbol).some((declaration) =>
				/\/node_modules\/(?:@types\/)?react\//u.test(declaration.getSourceFile().fileName.replaceAll("\\", "/")),
			),
	);
	if (named || !type.isUnionType()) {
		return named;
	}
	const elements = type
		.getTypes()
		.filter((part) => !(part.flags & (TypeFlags.Null | TypeFlags.Undefined | TypeFlags.StringLike | TypeFlags.NumberLike | TypeFlags.BooleanLike)));
	return elements.length > 0 && elements.every(reactResult);
}

export function reactComponent(checker: Checker, node: Node): boolean {
	if (!(isFunctionDeclaration(node) || isArrowFunction(node) || isFunctionExpression(node)) || node.parameters.length !== 1) {
		return false;
	}
	const declaration = isVariableDeclaration(node.parent) ? node.parent : node;
	const name = isArrowFunction(declaration) ? undefined : declaration.name;
	const statement = isVariableDeclaration(declaration) ? declaration.parent.parent : declaration;
	if (name === undefined || !isIdentifier(name) || !/^[A-Z]/u.test(name.text) || !isSourceFile(statement.parent)) {
		return false;
	}
	const signature = checker.getSignatureFromDeclaration(node);
	return signature !== undefined && reactResult(signature.getReturnType());
}

function propSignature(signature: Signature): readonly ParameterDeclaration[] {
	const declaration = signatureDeclaration(signature);
	return declaration !== undefined
		&& (isFunctionTypeNode(declaration) || isMethodSignatureDeclaration(declaration) || isCallSignatureDeclaration(declaration))
		? declaration.parameters
		: [];
}

export function reactPropParameters(checker: Checker, sources: readonly SourceFile[]): ReadonlySet<ParameterDeclaration> {
	const parameters = new Set<ParameterDeclaration>();
	const seen = new Set<Type>();
	function props(type: Type): void {
		if (seen.has(type) || browserLibraryType(type)) {
			return;
		}
		seen.add(type);
		for (const signature of type.getCallSignatures()) {
			for (const parameter of propSignature(signature)) {
				parameters.add(parameter);
			}
		}
		if (isUnionOrIntersection(type)) {
			for (const member of type.getTypes()) {
				props(member);
			}
		}
		for (const property of typesOf(checker, type.getProperties())) {
			props(property);
		}
	}
	function visit(node: Node): void {
		if (reactComponent(checker, node) && isFunctionLike(node) && node.parameters[0] !== undefined) {
			props(checker.getTypeAtLocation(node.parameters[0]));
		}
		node.forEachChild(visit);
	}
	for (const source of sources) {
		visit(source);
	}
	return parameters;
}
