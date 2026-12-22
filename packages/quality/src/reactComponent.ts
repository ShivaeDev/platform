import {
	isArrowFunction,
	isFunctionDeclaration,
	isFunctionExpression,
	isIdentifier,
	isSourceFile,
	isVariableDeclaration,
	type Node,
	type SourceFile,
	SyntaxKind,
} from "@typescript/native/ast";
import { type Checker, type Signature, type Type, TypeFlags } from "@typescript/native/sync";
import { declarationsOf, isFunctionLike, isUnionOrIntersection } from "#compiler/nodes.ts";
import type { PackageProgram } from "#compiler/packageProgram.ts";
import { typesOf } from "#compiler/symbols.ts";
import { nodesWhere } from "#ts7/rules/stories/syntax.ts";
import { valueType } from "#valueType.ts";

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

const PROP_SIGNATURES: ReadonlySet<SyntaxKind> = new Set([SyntaxKind.FunctionType, SyntaxKind.MethodSignature, SyntaxKind.CallSignature]);

function ownParameters({ declaration }: Signature, own: ReadonlySet<string>): readonly Node[] {
	if (declaration === undefined || !own.has(declaration.path) || !PROP_SIGNATURES.has(declaration.kind)) {
		return [];
	}
	const written = declaration.resolve();
	return written !== undefined && isFunctionLike(written) ? written.parameters : [];
}

// Every question waits for the compiler's process, so the types that props reach are asked a level at a time.
export function reactPropParameters({ api, checker }: PackageProgram, sources: readonly SourceFile[]): ReadonlySet<Node> {
	const own = new Set<string>(sources.map((source) => source.path));
	const components = sources.flatMap((source) =>
		nodesWhere(source, isFunctionLike).flatMap((node) => (reactComponent(checker, node) ? node.parameters.slice(0, 1) : [])),
	);
	const parameters = new Set<Node>();
	const seen = new Set<Type>();
	let level = checker.getTypeAtLocation(components);
	while (level.length > 0) {
		const fresh = [...new Set(level).difference(seen)].filter((type) => !valueType(type));
		const signatures = api.batch(...fresh.map((type) => type.getCallSignatures.gen())).flat();
		const members = api.batch(...fresh.filter(isUnionOrIntersection).map((type) => type.getTypes.gen())).flat();
		const properties = api.batch(...fresh.map((type) => type.getProperties.gen())).flat();
		for (const type of fresh) {
			seen.add(type);
		}
		for (const parameter of signatures.flatMap((signature) => ownParameters(signature, own))) {
			parameters.add(parameter);
		}
		level = [...members, ...typesOf(checker, properties)];
	}
	return parameters;
}
