import {
	type CallExpression,
	type Expression,
	isCallExpression,
	isExpression,
	isIdentifier,
	isParameterDeclaration,
	type Node,
	type ParameterDeclaration,
	type SourceFile,
} from "@typescript/native/ast";
import type { Checker } from "@typescript/native/sync";
import { signatureDeclaration } from "#compiler/nodes.ts";
import type { PackageProgram } from "#compiler/packageProgram.ts";
import { askSignatures, signatureAt, symbolAt } from "#compiler/symbols.ts";
import { resolvedValue } from "#ts7/serviceModelSyntax.ts";

function callsIn(source: SourceFile): readonly CallExpression[] {
	const calls: CallExpression[] = [];
	function visit(node: Node): void {
		if (isCallExpression(node)) {
			calls.push(node);
		}
		node.forEachChild(visit);
	}
	visit(source);
	return calls;
}

export function parameterOrigins(compiled: PackageProgram, sources: readonly SourceFile[]) {
	const { checker } = compiled;
	let calls: Map<ParameterDeclaration, (Expression | undefined)[]> | undefined;
	function argumentsIn() {
		if (calls !== undefined) {
			return calls;
		}
		const arguments_ = new Map<ParameterDeclaration, (Expression | undefined)[]>();
		askSignatures(compiled, sources.flatMap(callsIn));
		function visit(node: Node): void {
			if (isCallExpression(node)) {
				const declaration = signatureDeclaration(signatureAt(checker, node));
				for (const [index, parameter] of (declaration?.parameters ?? []).entries()) {
					const argument = node.arguments[index];
					if (!isParameterDeclaration(parameter)) {
						continue;
					}
					const values = arguments_.get(parameter) ?? [];
					values.push(argument);
					arguments_.set(parameter, values);
				}
			}
			node.forEachChild(visit);
		}
		for (const source of sources) {
			visit(source);
		}
		calls = arguments_;
		return arguments_;
	}
	return (parameter: ParameterDeclaration, accepts: (value: Node) => boolean): boolean => originates(checker, parameter, accepts, argumentsIn);
}

function originates(
	checker: Checker,
	node: Node,
	accepts: (value: Node) => boolean,
	argumentsIn: () => ReadonlyMap<ParameterDeclaration, readonly (Expression | undefined)[]>,
	seen: ReadonlySet<Node> = new Set(),
): boolean {
	if (seen.has(node)) {
		return false;
	}
	if (accepts(node)) {
		return true;
	}
	const visited = new Set([...seen, node]);
	if (isExpression(node)) {
		const value = resolvedValue(checker, node);
		if (value !== node) {
			return originates(checker, value, accepts, argumentsIn, visited);
		}
	}
	const declared = isIdentifier(node) ? symbolAt(checker, node)?.valueDeclaration?.resolve() : node;
	if (declared === undefined || !isParameterDeclaration(declared)) {
		return false;
	}
	const values = argumentsIn().get(declared) ?? [];
	return values.length > 0 && values.every((value) => value !== undefined && originates(checker, value, accepts, argumentsIn, visited));
}
