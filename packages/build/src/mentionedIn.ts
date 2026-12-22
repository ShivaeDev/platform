import {
	type Declaration,
	findAncestor,
	type Identifier,
	isExportDeclaration,
	isExpressionWithTypeArguments,
	isIdentifier,
	isImportDeclaration,
	isImportTypeNode,
	isLiteralTypeNode,
	isPropertyAccessExpression,
	isQualifiedName,
	isStringLiteral,
	isTypeQueryNode,
	isTypeReferenceNode,
	type Node,
} from "@typescript/native/ast";
import { type Checker, SymbolFlags, type Symbol as TypeScriptSymbol } from "@typescript/native/sync";
import { declarationsOf } from "#typeReading.ts";

export interface MissingImport {
	readonly file: string;
	readonly specifier: string;
}

export interface Mentioned {
	readonly missing: MissingImport | undefined;
	readonly types: readonly TypeScriptSymbol[];
}

function namedIn(node: Node): Node | undefined {
	if (isTypeReferenceNode(node)) {
		return node.typeName;
	}
	if (isTypeQueryNode(node)) {
		return node.exprName;
	}
	return isExpressionWithTypeArguments(node) ? node.expression : undefined;
}

function firstName(name: Node): Identifier | undefined {
	if (isQualifiedName(name)) {
		return firstName(name.left);
	}
	if (isPropertyAccessExpression(name)) {
		return firstName(name.expression);
	}
	return isIdentifier(name) ? name : undefined;
}

function targetOf(checker: Checker, name: Node): TypeScriptSymbol | undefined {
	const symbol = checker.getSymbolAtLocation(name);
	return symbol !== undefined && symbol.flags & SymbolFlags.Alias ? checker.getAliasedSymbol(symbol) : symbol;
}

function aliasThatFindsNothing(checker: Checker, symbol: TypeScriptSymbol): TypeScriptSymbol {
	const next = checker.getImmediateAliasedSymbol(symbol);
	return next === undefined || !(next.flags & SymbolFlags.Alias) ? symbol : aliasThatFindsNothing(checker, next);
}

function missingName(checker: Checker, name: Identifier): MissingImport | undefined {
	const symbol = checker.getSymbolAtLocation(name);
	if (symbol === undefined || !(symbol.flags & SymbolFlags.Alias) || !checker.isUnknownSymbol(checker.getAliasedSymbol(symbol))) {
		return undefined;
	}
	const [declared] = declarationsOf(aliasThatFindsNothing(checker, symbol)).flatMap(
		(declaration) => findAncestor(declaration, isImportDeclaration) ?? findAncestor(declaration, isExportDeclaration) ?? [],
	);
	const specifier = declared?.moduleSpecifier;
	return declared !== undefined && specifier !== undefined && isStringLiteral(specifier)
		? { file: declared.getSourceFile().fileName, specifier: specifier.text }
		: undefined;
}

function missingImportType(checker: Checker, node: Node): MissingImport | undefined {
	const literal = isImportTypeNode(node) && isLiteralTypeNode(node.argument) ? node.argument.literal : undefined;
	return literal !== undefined && isStringLiteral(literal) && checker.getSymbolAtLocation(literal) === undefined
		? { file: node.getSourceFile().fileName, specifier: literal.text }
		: undefined;
}

export function mentionedIn(checker: Checker, declaration: Declaration): Mentioned {
	const types: TypeScriptSymbol[] = [];
	let missing: MissingImport | undefined;
	function visit(node: Node) {
		const name = namedIn(node);
		const first = name === undefined ? undefined : firstName(name);
		missing ??= first === undefined ? missingImportType(checker, node) : missingName(checker, first);
		const target = name === undefined ? undefined : targetOf(checker, name);
		if (target !== undefined) {
			types.push(target);
		}
		node.forEachChild(visit);
	}
	visit(declaration);
	return { missing, types };
}
