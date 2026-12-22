import type { SourceFile } from "@typescript/native/ast";
import { type Checker, type Program, SymbolFlags, type Type, type Symbol as TypeScriptSymbol } from "@typescript/native/sync";
import type { DeclaredClass } from "#facts.ts";
import { sameMembers } from "#sameMembers.ts";

interface ExportedSchema {
	readonly declared: DeclaredClass;
	readonly type: Type;
}

function exportsOf(checker: Checker, source: SourceFile): readonly (readonly [string, TypeScriptSymbol])[] {
	const module = checker.getSymbolAtLocation(source);
	return (module === undefined ? [] : checker.getExportsOfModule(module)).map(
		(exported) => [exported.name, exported.flags & SymbolFlags.Alias ? checker.getAliasedSymbol(exported) : exported] as const,
	);
}

// A schema re-exported under another name is imported by the name its declaring file exports it as.
function schemaOf(checker: Checker, symbol: TypeScriptSymbol): ExportedSchema | undefined {
	const declaration = symbol.valueDeclaration?.resolve();
	const value = declaration === undefined || !(symbol.flags & SymbolFlags.Variable) ? undefined : checker.getTypeOfSymbol(symbol);
	const decoded = value?.getProperty("Type");
	if (declaration === undefined || decoded === undefined || value?.getProperty("ast") === undefined) {
		return undefined;
	}
	const file = declaration.getSourceFile();
	const exportName = exportsOf(checker, file).find(([, exported]) => exported === symbol)?.[0];
	return exportName === undefined
		? undefined
		: { declared: { className: exportName, exportName, file: file.fileName }, type: checker.getTypeOfSymbol(decoded) };
}

// The schemas exported by the files a module reaches, which are looked up when the first type that travels by name asks for one.
export function exportedSchemas(
	checker: Checker,
	program: Program,
	reached: readonly string[],
): (members: readonly Type[]) => readonly DeclaredClass[] {
	let found: readonly ExportedSchema[] | undefined;
	function all() {
		if (found === undefined) {
			const sources = reached.flatMap((file) => program.getSourceFile(file) ?? []);
			const symbols = new Set(sources.flatMap((source) => exportsOf(checker, source).map(([, symbol]) => symbol)));
			found = [...symbols].flatMap((symbol) => schemaOf(checker, symbol) ?? []);
		}
		return found;
	}
	return (members) =>
		all().flatMap((schema) =>
			sameMembers(checker, schema.type.isUnionType() ? schema.type.getTypes() : [schema.type], members) ? [schema.declared] : [],
		);
}
