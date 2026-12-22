import {
	type Declaration,
	findAncestor,
	type Identifier,
	isExportDeclaration,
	isExpressionWithTypeArguments,
	isIdentifier,
	isImportDeclaration,
	isImportTypeNode,
	isInterfaceDeclaration,
	isLiteralTypeNode,
	isPropertyAccessExpression,
	isQualifiedName,
	isStringLiteral,
	isTypeAliasDeclaration,
	isTypeQueryNode,
	isTypeReferenceNode,
	type Node,
} from "@typescript/native/ast";
import { type Checker, SymbolFlags, type Type, TypeFlags, type Symbol as TypeScriptSymbol } from "@typescript/native/sync";
import type { ModuleProgram } from "#compiler/moduleProgram.ts";
import { reachedFiles } from "#reachedFiles.ts";
import { declarationsOf } from "#typeReading.ts";

export interface MissingImport {
	readonly file: string;
	readonly specifier: string;
}

export function unresolved({ file, specifier }: MissingImport): string {
	return `but ${file} imports from "${specifier}", which resolves to nothing; write that file or correct the import`;
}

interface Mentioned {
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

// Through each file that only passes the name on, to the import that finds nothing.
function lastAlias(checker: Checker, symbol: TypeScriptSymbol): TypeScriptSymbol {
	const next = checker.getImmediateAliasedSymbol(symbol);
	return next === undefined || !(next.flags & SymbolFlags.Alias) ? symbol : lastAlias(checker, next);
}

function missingName(checker: Checker, name: Identifier): MissingImport | undefined {
	const symbol = checker.getSymbolAtLocation(name);
	if (symbol === undefined || !(symbol.flags & SymbolFlags.Alias) || !checker.isUnknownSymbol(checker.getAliasedSymbol(symbol))) {
		return undefined;
	}
	const [declared] = declarationsOf(lastAlias(checker, symbol)).flatMap(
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

function mentionedIn(checker: Checker, declaration: Declaration): Mentioned {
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

function typesNamedBy(checker: Checker, read: Map<string, Mentioned>, symbol: TypeScriptSymbol): readonly Mentioned[] {
	return symbol.declarations
		.filter(({ path }) => !path.includes("/node_modules/"))
		.flatMap((handle) => {
			const key = `${handle.path}\u0000${handle.index}`;
			const known = read.get(key);
			if (known !== undefined) {
				return [known];
			}
			const declaration = handle.resolve();
			if (declaration === undefined || !(isInterfaceDeclaration(declaration) || isTypeAliasDeclaration(declaration))) {
				return [];
			}
			const found = mentionedIn(checker, declaration);
			read.set(key, found);
			return [found];
		});
}

// The keys of an unknown type are every string, number and symbol.
function isUnknown(type: Type): boolean {
	return type.isUnionType() ? type.getTypes().some(({ flags }) => (flags & TypeFlags.ESSymbol) !== 0) : (type.flags & TypeFlags.Any) !== 0;
}

// TypeScript drops an unknown base type and an unknown key without a word, so only the declarations of a type still name what it
// lost. A type that became any keeps no declaration, so the imports of the files behind the operation answer for it.
export function missingImports({ checker, files }: ModuleProgram, generated: string) {
	const read = new Map<string, Mentioned>();
	function declared(type: Type): MissingImport | undefined {
		const seen = new Set<TypeScriptSymbol>();
		const pending = [type.getAliasSymbol(), type.getSymbol()].filter((symbol) => symbol !== undefined);
		for (let symbol = pending.pop(); symbol !== undefined; symbol = pending.pop()) {
			if (seen.has(symbol)) {
				continue;
			}
			seen.add(symbol);
			const named = typesNamedBy(checker, read, symbol);
			const missing = named.find((each) => each.missing !== undefined)?.missing;
			if (missing !== undefined) {
				return missing;
			}
			pending.push(...named.flatMap(({ types }) => types));
		}
		return undefined;
	}
	function behind(operation: string): MissingImport | undefined {
		const [first] = reachedFiles(files, operation, generated).flatMap((file) =>
			(files.get(file)?.unresolved ?? []).map((specifier) => ({ file, specifier })),
		);
		return first;
	}
	return (operation: string, type: Type): string | undefined => {
		const missing = declared(type) ?? ([type, ...type.getAliasTypeArguments()].some(isUnknown) ? behind(operation) : undefined);
		return missing === undefined ? undefined : unresolved(missing);
	};
}
