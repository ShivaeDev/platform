import { type Declaration, isClassDeclaration, type SourceFile } from "typescript/ast";
import { type Checker, isTypeReference, type Program, SymbolFlags, type Type, type Symbol as TypeScriptSymbol } from "typescript/sync";
import type { DeclaredClass, Literal } from "#facts.ts";

export interface TypeReading {
	readonly checker: Checker;
	readonly exactOptionals: boolean;
	readonly program: Program;
	readonly refuse: (type: Type, path: string, instead: string) => undefined;
	readonly refuseServerOnly: (path: string, schemaClass?: string) => undefined;
	readonly schemasOf: (members: readonly Type[]) => readonly DeclaredClass[];
}

// A symbol names its declarations by file and index; resolving one fetches that file's tree from the compiler.
export function declarationsOf(symbol: TypeScriptSymbol | undefined): readonly Declaration[] {
	return symbol?.declarations.flatMap((handle) => handle.resolve() ?? []) ?? [];
}

// TypeScript spells a declaration's path in lower case where the file system ignores case.
export function declaredIn(type: Type, module: string): boolean {
	const pattern = new RegExp(`[/\\\\]effect[/\\\\](?:dist|src)[/\\\\]${module}\\.(?:d\\.)?ts$`, "iu");
	return (type.getAliasSymbol() ?? type.getSymbol())?.declarations.some(({ path }) => pattern.test(path)) === true;
}

export function isLibrarySymbol({ program }: TypeReading, symbol: TypeScriptSymbol): boolean {
	return symbol.declarations.some(({ path }) => program.getSourceFileMetadataByPath(path)?.isDefaultLibrary === true);
}

export function isLibraryType(reading: TypeReading, type: Type, name: string): boolean {
	const symbol = type.getSymbol();
	return symbol?.name === name && isLibrarySymbol(reading, symbol);
}

export function unaliased(checker: Checker, symbol: TypeScriptSymbol): TypeScriptSymbol {
	return symbol.flags & SymbolFlags.Alias ? checker.getAliasedSymbol(symbol) : symbol;
}

export function exportsOf(checker: Checker, source: SourceFile): readonly (readonly [string, TypeScriptSymbol])[] {
	const module = checker.getSymbolAtLocation(source);
	return (module === undefined ? [] : checker.getExportsOfModule(module)).map((exported) => [exported.name, unaliased(checker, exported)] as const);
}

export function declaredAs(checker: Checker, symbol: TypeScriptSymbol, declaration: Declaration): DeclaredClass | undefined {
	const file = declaration.getSourceFile();
	const exportName = exportsOf(checker, file).find(([, exported]) => exported === symbol)?.[0];
	return exportName === undefined ? undefined : { className: symbol.name, exportName, file: file.fileName };
}

export function declaredClass({ checker }: TypeReading, symbol: TypeScriptSymbol): DeclaredClass | undefined {
	const declaration = declarationsOf(symbol).find(isClassDeclaration);
	return declaration === undefined ? undefined : declaredAs(checker, symbol, declaration);
}

export function isSchemaClass({ checker }: TypeReading, symbol: TypeScriptSymbol): boolean {
	const declaration = declarationsOf(symbol).find(isClassDeclaration);
	if (declaration === undefined) {
		return false;
	}
	const staticSide = checker.getTypeOfSymbolAtLocation(symbol, declaration);
	return staticSide.getProperty("ast") !== undefined && staticSide.getProperty("fields") !== undefined;
}

export function typeArguments(checker: Checker, type: Type): readonly Type[] {
	return isTypeReference(type) ? checker.getTypeArguments(type) : [];
}

export function literalOf(type: Type): Literal | undefined {
	return type.isStringLiteralType() || type.isNumberLiteralType() || type.isBooleanLiteralType() ? type.value : undefined;
}
